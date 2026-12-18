const {
  crearPartida,
  unirsePartida,
  buscarPartidaPublica,
  iniciarPartida,
  finalizarPartidaPorTiempo,
  actualizarPosicionJugador,
  obtenerPartida,
  obtenerEstadoFantasma,
  eliminarJugadorPartida,
  registrarAtaqueJugador,
  registrarVictoriaPartida,
  registrarRecogidaLlave,
  obtenerProgresoPartida,
  actualizarProgresoPartida,
  intentarEventoMansion,
  obtenerEstadoObjetos,
  registrarRecogidaObjeto,
  registrarEvasionFantasma,
  usarObjeto,
} = require("../rooms/RoomManager");

// ==========================================
// VALIDAR PERSONAJE
// ==========================================

// Comprobamos que el personaje elegido sea válido
function validarPersonaje(tipo) {
  return tipo === "chica" || tipo === "chico" ? tipo : null;
}

function normalizarNombreJugador(nombre) {
  if (typeof nombre !== "string") return null;

  const normalizado = nombre
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return Array.from(normalizado).slice(0, 15).join("") || null;
}

function validarDatosJugador(socket, datos) {
  const nombre = normalizarNombreJugador(datos?.nombre);

  if (!nombre) {
    socket.emit("error-partida", {
      mensaje: "Introduce un nombre válido de hasta 15 caracteres.",
    });

    return null;
  }

  const tipo = validarPersonaje(datos?.tipo);

  if (!tipo) {
    socket.emit("error-partida", {
      mensaje: "Selecciona un personaje válido.",
    });

    return null;
  }

  return { nombre, tipo };
}

function normalizarCodigoPartida(codigo) {
  if (typeof codigo !== "string") return null;

  const normalizado = codigo.trim().toUpperCase();

  return /^[A-HJ-NP-Z2-9]{6}$/.test(normalizado) ? normalizado : null;
}

function comprobarJugadorLibre(socket) {
  if (!socket.partidaActual) return true;

  socket.emit("error-partida", {
    mensaje: "Ya estás en una partida. Sal de ella antes de unirte a otra.",
  });
  return false;
}

// ==========================================
// GESTIONAR SALIDA DE UN JUGADOR
// ==========================================

function gestionarSalidaJugador(socket, io, cancelarTemporizador) {
  const codigo = socket.partidaActual;

  if (!codigo) return;

  const resultado = eliminarJugadorPartida(codigo, socket.id);

  socket.partidaActual = null;
  socket.leave(codigo);

  if (!resultado) return;

  if (!resultado.partida) {
    cancelarTemporizador(codigo);
    console.log(resultado.jugador.nombre, "ha abandonado la partida:", codigo);
    return;
  }

  // Avisamos a los demás jugadores
  io.to(codigo).emit("jugador-salio", {
    nombre: resultado.jugador.nombre,
    mensaje: `${resultado.jugador.nombre} ha abandonado la partida.`,
    jugadores: resultado.partida.jugadores,
  });

  // Actualizamos la lista de jugadores
  io.to(codigo).emit("jugadores-actualizados", {
    codigo,
    jugadores: resultado.partida.jugadores,
  });

  console.log(resultado.jugador.nombre, "ha abandonado la partida:", codigo);
}

// ==========================================
// CONFIGURAR CONEXIONES Y EVENTOS
// ==========================================

function configurarSockets(io) {
  const temporizadoresPartida = new Map();
  const cancelarTemporizador = (codigo) => {
    const temporizador = temporizadoresPartida.get(codigo);
    if (temporizador) clearTimeout(temporizador);
    temporizadoresPartida.delete(codigo);
  };
  const emitirFinPartida = (codigo, resultado) => {
    cancelarTemporizador(codigo);
    io.to(codigo).emit("partida-terminada", {
      codigo,
      ...resultado,
    });
  };
  const programarFinPartida = (codigo, terminaEn) => {
    cancelarTemporizador(codigo);

    const comprobarFin = () => {
      const restante = terminaEn - Date.now();
      if (restante > 0) {
        temporizadoresPartida.set(
          codigo,
          setTimeout(comprobarFin, restante),
        );
        return;
      }

      temporizadoresPartida.delete(codigo);
      const resultado = finalizarPartidaPorTiempo(codigo);
      if (resultado) emitirFinPartida(codigo, resultado);
    };

    temporizadoresPartida.set(
      codigo,
      setTimeout(comprobarFin, Math.max(0, terminaEn - Date.now())),
    );
  };

  io.on("connection", (socket) => {
    console.log("Jugador conectado:", socket.id);

    // ========================================
    // EVENTO 1: CREAR PARTIDA PRIVADA O PÚBLICA
    // ========================================

    socket.on("crear-partida", (datos = {}) => {
      if (!comprobarJugadorLibre(socket)) return;

      const datosJugador = validarDatosJugador(socket, datos);
      if (!datosJugador) return;
      const { nombre: nombreJugador, tipo } = datosJugador;

      // Comprobamos el tipo de partida
      const tipoPartida =
        datos.tipoPartida === "publica" ? "publica" : "privada";

      // Creamos la partida
      const partida = crearPartida(socket.id, nombreJugador, tipo, tipoPartida);

      // Añadimos al jugador a la sala de Socket.IO
      socket.join(partida.codigo);
      socket.partidaActual = partida.codigo;

      // Enviamos la confirmación al creador
      socket.emit("partida-creada", {
        codigo: partida.codigo,
        tipoPartida: partida.tipoPartida,
        jugadores: partida.jugadores,

        // Enviamos las posiciones aleatorias
        posicionesLlaves: partida.posicionesLlaves,
        llaves: partida.llaves,
      });

      // Actualizamos la lista de jugadores
      io.to(partida.codigo).emit("jugadores-actualizados", {
        codigo: partida.codigo,
        jugadores: partida.jugadores,
      });

      console.log("Partida", tipoPartida, "creada:", partida.codigo);
    });

    // ========================================
    // EVENTO 2: UNIRSE A UNA PARTIDA PRIVADA
    // ========================================

    socket.on("unirse-partida", (datos = {}) => {
      if (!comprobarJugadorLibre(socket)) return;

      const datosJugador = validarDatosJugador(socket, datos);
      if (!datosJugador) return;
      const { nombre: nombreJugador, tipo } = datosJugador;
      const codigo = normalizarCodigoPartida(datos?.codigo);

      if (!codigo) {
        socket.emit("error-partida", {
          mensaje: "El código debe tener 6 caracteres válidos.",
        });
        return;
      }

      const resultado = unirsePartida(
        codigo,
        socket.id,
        nombreJugador,
        tipo,
      );

      if (!resultado.correcto) {
        socket.emit("error-partida", {
          mensaje: resultado.mensaje,
        });

        return;
      }

      const partida = resultado.partida;

      socket.join(partida.codigo);
      socket.partidaActual = partida.codigo;

      socket.emit("partida-unida", {
        codigo: partida.codigo,
        jugadores: partida.jugadores,

        // Enviamos las posiciones de las mismas tres llaves
        posicionesLlaves: partida.posicionesLlaves,
        llaves: partida.llaves,
      });

      io.to(partida.codigo).emit("jugadores-actualizados", {
        codigo: partida.codigo,
        jugadores: partida.jugadores,
      });

      console.log(nombreJugador, "se ha unido a la partida:", partida.codigo);
    });

    // ========================================
    // EVENTO 3: BUSCAR PARTIDA PÚBLICA ALEATORIA
    // ========================================

    socket.on("buscar-partida-aleatoria", (datos = {}) => {
      if (!comprobarJugadorLibre(socket)) return;

      const datosJugador = validarDatosJugador(socket, datos);
      if (!datosJugador) return;
      const { nombre: nombreJugador, tipo } = datosJugador;

      // Buscamos una partida pública disponible
      const resultado = buscarPartidaPublica(socket.id, nombreJugador, tipo);

      if (!resultado.correcto) {
        socket.emit("error-partida", {
          mensaje: "No se ha podido encontrar una partida.",
        });

        return;
      }

      const partida = resultado.partida;

      // Añadimos al jugador a la sala
      socket.join(partida.codigo);
      socket.partidaActual = partida.codigo;

      // Informamos al jugador de que ha encontrado una partida
      socket.emit("partida-encontrada", {
        codigo: partida.codigo,
        jugadores: partida.jugadores,
        tipoPartida: partida.tipoPartida,
        creada: resultado.creada,

        // Enviamos las posiciones de las llaves
        posicionesLlaves: partida.posicionesLlaves,
        llaves: partida.llaves,
      });

      // Actualizamos a todos los jugadores de la sala
      io.to(partida.codigo).emit("jugadores-actualizados", {
        codigo: partida.codigo,
        jugadores: partida.jugadores,
      });

      if (resultado.creada) {
        console.log(
          nombreJugador,
          "ha creado una nueva sala pública:",
          partida.codigo,
        );
      } else {
        console.log(
          nombreJugador,
          "se ha unido a una sala pública:",
          partida.codigo,
        );
      }
    });

    // ========================================
    // EVENTO 4: INICIAR PARTIDA
    // ========================================

    socket.on("iniciar-partida", (datos = {}) => {
      const codigo = normalizarCodigoPartida(datos?.codigo);
      if (!codigo) {
        socket.emit("error-partida", {
          mensaje: "El código de partida no es válido.",
        });
        return;
      }

      const resultado = iniciarPartida(codigo, socket.id);

      if (!resultado.correcto) {
        socket.emit("error-partida", {
          mensaje: resultado.mensaje,
        });

        return;
      }

      programarFinPartida(codigo, resultado.partida.terminaEn);
      const fechaServidor = Date.now();

      // Avisamos a todos los jugadores de que comienza la partida
      io.to(codigo).emit("partida-iniciada", {
        codigo,
        jugadores: resultado.partida.jugadores,
        fechaServidor,
        terminaEn: resultado.partida.terminaEn,
        duracionPartidaMs:
          resultado.partida.terminaEn - resultado.partida.iniciadaEn,

        // Enviamos el estado de las llaves
        llaves: resultado.partida.llaves,

        // Enviamos las posiciones aleatorias compartidas
        posicionesLlaves: resultado.partida.posicionesLlaves,
        objetos: obtenerEstadoObjetos(codigo),
        fantasma: obtenerEstadoFantasma(codigo),

        totalLlaves: 0,
        progreso: obtenerProgresoPartida(codigo),
      });

      console.log("Partida iniciada:", codigo);
    });

    // ========================================
    // EVENTO 5: COMPARTIR MOVIMIENTO
    // ========================================

    socket.on("movimiento-jugador", (datos) => {
      if (!datos) return;

      const jugador = actualizarPosicionJugador(
        datos.codigo,
        socket.id,
        datos.x,
        datos.y,
        datos.direccion,
        datos.moviendose,
      );

      if (!jugador) {
        const partida = obtenerPartida(datos.codigo);
        const jugadorActual = partida?.jugadores.find(
          (jugadorSala) => jugadorSala.id === socket.id,
        );

        if (jugadorActual) {
          socket.emit("movimiento-rechazado", {
            x: jugadorActual.x,
            y: jugadorActual.y,
            direccion: jugadorActual.direccion || "abajo",
          });
        }
        return;
      }

      socket.to(datos.codigo).emit("jugador-movido", {
        id: jugador.id,
        nombre: jugador.nombre,
        x: jugador.x,
        y: jugador.y,
        direccion: jugador.direccion,
        moviendose: jugador.moviendose,
      });

      io.to(datos.codigo).emit(
        "fantasma-movido",
        obtenerEstadoFantasma(datos.codigo),
      );

      const recompensaEvasion = registrarEvasionFantasma(
        datos.codigo,
        socket.id,
      );
      if (recompensaEvasion) {
        io.to(datos.codigo).emit("progreso-partida", {
          progreso: obtenerProgresoPartida(datos.codigo),
          recompensas: [recompensaEvasion],
        });
      }

      const progreso = actualizarProgresoPartida(datos.codigo);
      if (progreso) {
        io.to(datos.codigo).emit("progreso-partida", progreso);
      }

      const evento = intentarEventoMansion(datos.codigo);
      if (evento) {
        io.to(datos.codigo).emit("evento-mansion", evento);
      }
    });

    // ========================================
    // EVENTO 6: ATAQUE DEL FANTASMA
    // ========================================

    socket.on("ataque-fantasma", () => {
      const codigo = socket.partidaActual;

      if (!codigo) return;

      const resultado = registrarAtaqueJugador(codigo, socket.id);

      if (!resultado) return;

      const jugador = resultado.jugador;

      io.to(codigo).emit("vidas-actualizadas", {
        jugadores: resultado.jugadores,
      });

      io.to(codigo).emit("jugador-recibio-dano", {
        id: jugador.id,
        nombre: jugador.nombre,
        vidas: jugador.vidas,
        eliminado: jugador.eliminado,
        mensaje: jugador.eliminado
          ? `${jugador.nombre} ha sido eliminado.`
          : `¡${jugador.nombre} ha perdido una vida!`,
      });

      if (resultado.derrota) {
        emitirFinPartida(codigo, {
          ganador: null,
          jugadores: resultado.jugadores,
          motivo: "vidas-agotadas",
          mensaje: "Todos los jugadores han perdido sus vidas.",
          resumen: resultado.resumen,
        });
      }

      console.log(jugador.nombre, "vidas restantes:", jugador.vidas);
    });

    // ========================================
    // EVENTO 7: RECOGER UNA LLAVE
    // ========================================

    socket.on("recoger-llave", (datos) => {
      const codigo = socket.partidaActual;

      if (!codigo) return;

      const resultado = registrarRecogidaLlave(
        codigo,
        socket.id,
        datos?.indice,
      );

      if (!resultado) {
        socket.emit("recogida-llave-rechazada", {
          indice: datos?.indice,
        });
        return;
      }

      // Compartimos el nuevo estado de las llaves
      io.to(codigo).emit("llaves-actualizadas", {
        codigo: resultado.codigo,
        llaves: resultado.llaves,
        totalLlaves: resultado.totalLlaves,
        jugador: resultado.jugador,
        recompensas: resultado.recompensas,
        progreso: resultado.progreso,
      });
    });

    socket.on("recoger-objeto", (datos) => {
      const codigo = socket.partidaActual;
      if (!codigo) return;

      const resultado = registrarRecogidaObjeto(
        codigo,
        socket.id,
        datos?.id,
      );
      if (!resultado) {
        socket.emit("recogida-objeto-rechazada", { id: datos?.id });
        return;
      }

      io.to(codigo).emit("objetos-actualizados", {
        objetos: resultado.objetos,
        jugador: resultado.jugador,
        tipo: resultado.tipo,
        recompensas: resultado.recompensas,
        progreso: resultado.progreso,
      });

      if (resultado.tipo === "pocion") {
        io.to(codigo).emit("vidas-actualizadas", {
          jugadores: resultado.jugadores,
        });
      }
    });

    socket.on("usar-objeto", () => {
      const codigo = socket.partidaActual;
      if (!codigo) return;

      const resultado = usarObjeto(codigo, socket.id);
      if (!resultado) {
        socket.emit("uso-objeto-rechazado");
        return;
      }

      io.to(codigo).emit("objeto-usado", {
        jugador: resultado.jugador,
        fantasma: resultado.fantasma,
        duracionMs: resultado.duracionMs,
        mensaje: `${resultado.jugador.nombre} ha usado una bomba de humo.`,
      });
      io.to(codigo).emit("fantasma-movido", resultado.fantasma);
    });

    // ========================================
    // EVENTO 8: ESCAPAR DE LA MANSIÓN
    // ========================================

    socket.on("jugador-escapo", () => {
      const codigo = socket.partidaActual;

      if (!codigo) return;

      const resultado = registrarVictoriaPartida(codigo, socket.id);

      if (!resultado) {
        socket.emit("salida-rechazada");
        return;
      }

      emitirFinPartida(codigo, {
        ganador: resultado.ganador,
        jugadores: resultado.jugadores,
        motivo: resultado.motivo,
        mensaje:
          resultado.motivo === "tiempo-agotado"
            ? resultado.mensaje
            : `¡${resultado.ganador.nombre} ha conseguido escapar!`,
        resumen: resultado.resumen,
      });
    });

    // ========================================
    // EVENTO 9: SALIR VOLUNTARIAMENTE
    // ========================================

    socket.on("salir-partida", () => {
      gestionarSalidaJugador(socket, io, cancelarTemporizador);
    });

    // ========================================
    // EVENTO 10: DESCONEXIÓN
    // ========================================

    socket.on("disconnect", () => {
      console.log("Jugador desconectado:", socket.id);

      gestionarSalidaJugador(socket, io, cancelarTemporizador);
    });
  });
}

module.exports = configurarSockets;
