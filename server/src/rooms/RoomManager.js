// Guardamos todas las partidas creadas
const partidas = new Map();
const mundo = require("../../../shared/gameWorld.json");

// Número máximo de jugadores por partida
const MAX_JUGADORES = 4;
const DURACION_PARTIDA_MS = 2 * 60 * 1000;

// Distancia mínima entre dos llaves
const DISTANCIA_MINIMA_LLAVES = 180;
const DIRECCIONES_VALIDAS = new Set([
  "arriba",
  "abajo",
  "izquierda",
  "derecha",
]);
const XP_POR_NIVEL = 100;
const DURACION_MISION_SUPERVIVENCIA = 60;
const EVENTOS_MANSION = [
  {
    tipo: "apagón",
    duracionMs: 7000,
    mensaje: "Las luces se apagan por un momento...",
  },
  {
    tipo: "niebla",
    duracionMs: 10000,
    mensaje: "Una niebla misteriosa cubre la mansión.",
  },
  {
    tipo: "pista-llave",
    duracionMs: 9000,
    mensaje: "Una señal misteriosa revela una llave cercana.",
  },
];

// ==========================================
// GENERAR POSICIONES ALEATORIAS DE LAS LLAVES
// ==========================================

function generarPosicionesLlaves() {
  const posiciones = [];
  let intentos = 0;

  // Generamos tres ubicaciones diferentes
  while (posiciones.length < 3 && intentos < 2000) {
    intentos++;
    // Elegimos una zona aleatoria
    const indiceZona = Math.floor(Math.random() * mundo.keyZones.length);

    const zona = mundo.keyZones[indiceZona];

    // Generamos una posición dentro de esa zona
    const x = Math.floor(Math.random() * (zona.xMax - zona.xMin) + zona.xMin);

    const y = Math.floor(Math.random() * (zona.yMax - zona.yMin) + zona.yMin);

    if (colisionaConObstaculo(x, y, 12)) continue;

    // Comprobamos la distancia con las llaves anteriores
    const demasiadoCerca = posiciones.some((llave) => {
      const distancia = Math.hypot(llave.x - x, llave.y - y);

      return distancia < DISTANCIA_MINIMA_LLAVES;
    });

    // Evitamos repetir posiciones demasiado próximas
    if (!demasiadoCerca) {
      posiciones.push({
        x,
        y,
      });
    }
  }

  const posicionesAlternativas = [
    { x: 500, y: 350 },
    { x: 1038, y: 350 },
    { x: 500, y: 800 },
  ];

  posicionesAlternativas.forEach((alternativa) => {
    if (
      posiciones.length < 3 &&
      posiciones.every(
        (llave) =>
          Math.hypot(llave.x - alternativa.x, llave.y - alternativa.y) >=
          DISTANCIA_MINIMA_LLAVES,
      )
    ) {
      posiciones.push(alternativa);
    }
  });

  if (posiciones.length < 3) {
    return [
      { x: 500, y: 350 },
      { x: 1038, y: 350 },
      { x: 500, y: 800 },
    ];
  }

  return posiciones;
}

function generarObjetosEspeciales(posicionesLlaves) {
  const tipos = ["pocion", "bomba-humo"];
  const objetos = [];

  tipos.forEach((tipo, indice) => {
    let posicion = null;
    let intentos = 0;

    while (!posicion && intentos < 2000) {
      intentos++;
      const zona =
        mundo.keyZones[Math.floor(Math.random() * mundo.keyZones.length)];
      const x = Math.floor(Math.random() * (zona.xMax - zona.xMin) + zona.xMin);
      const y = Math.floor(Math.random() * (zona.yMax - zona.yMin) + zona.yMin);

      const cercaDeLlave = posicionesLlaves.some(
        (llave) => Math.hypot(llave.x - x, llave.y - y) < 120,
      );
      const cercaDeObjeto = objetos.some(
        (objeto) => Math.hypot(objeto.x - x, objeto.y - y) < 180,
      );

      if (
        !colisionaConObstaculo(x, y, 12) &&
        !cercaDeLlave &&
        !cercaDeObjeto
      ) {
        posicion = { x, y };
      }
    }

    if (!posicion) {
      throw new Error(`No se pudo generar la ubicación del objeto ${tipo}.`);
    }

    objetos.push({
      id: `objeto-${indice}`,
      tipo,
      ...posicion,
      recogido: false,
    });
  });

  return objetos;
}

// ==========================================
// GENERAR CÓDIGO DE PARTIDA
// ==========================================

function generarCodigo() {
  const caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let codigo = "";

  for (let i = 0; i < 6; i++) {
    const posicion = Math.floor(Math.random() * caracteres.length);
    codigo += caracteres[posicion];
  }

  return codigo;
}

// ==========================================
// CREAR UN JUGADOR
// ==========================================

function crearJugador(socketId, nombreJugador, tipoPersonaje, slot) {
  const posicion = mundo.playerSpawns[slot];

  return {
    id: socketId,
    nombre: nombreJugador,
    tipo: tipoPersonaje,
    slot,
    color: mundo.playerColors[slot],
    x: posicion.x,
    y: posicion.y,

    vidas: 3,
    eliminado: false,
    ultimoAtaque: 0,
    ultimoMovimiento: Date.now(),
    puntos: 0,
    xp: 0,
    llavesRecogidas: 0,
    vidasPerdidas: 0,
    logros: [],
    bombaHumo: 0,
    persecucionFantasmaDesde: null,
    evasionFantasmaPremiada: false,
  };
}

function serializarJugador(jugador) {
  return {
    id: jugador.id,
    nombre: jugador.nombre,
    vidas: jugador.vidas,
    eliminado: jugador.eliminado,
    puntos: jugador.puntos,
    xp: jugador.xp,
    nivel: Math.floor(jugador.xp / XP_POR_NIVEL) + 1,
    xpEnNivel: jugador.xp % XP_POR_NIVEL,
    xpParaSiguienteNivel: XP_POR_NIVEL,
    llavesRecogidas: jugador.llavesRecogidas,
    bombaHumo: jugador.bombaHumo,
    logros: jugador.logros.map((logro) => ({ ...logro })),
  };
}

function obtenerProgresoPartida(codigo) {
  const partida = partidas.get(codigo);
  if (!partida) return null;

  return {
    misiones: partida.misiones.map((mision) => ({ ...mision })),
    jugadores: partida.jugadores.map(serializarJugador),
  };
}

function otorgarRecompensa(jugador, motivo, puntos, xp, deEquipo = false) {
  const nivelAnterior = Math.floor(jugador.xp / XP_POR_NIVEL) + 1;
  jugador.puntos += puntos;
  jugador.xp += xp;
  const nivel = Math.floor(jugador.xp / XP_POR_NIVEL) + 1;

  return {
    jugadorId: jugador.id,
    nombre: jugador.nombre,
    motivo,
    puntos,
    xp,
    nivel,
    subioNivel: nivel > nivelAnterior,
    deEquipo,
  };
}

function completarMision(partida, misionId, motivo, puntos, xp) {
  const mision = partida.misiones.find((misionActual) => misionActual.id === misionId);
  if (!mision || mision.completada) return [];

  mision.completada = true;
  mision.progreso = mision.objetivo;

  return partida.jugadores.map((jugador) =>
    otorgarRecompensa(jugador, motivo, puntos, xp, true),
  );
}

function desbloquearLogro(jugador, id, nombre) {
  if (jugador.logros.some((logro) => logro.id === id)) return;
  jugador.logros.push({ id, nombre });
}

function crearResumenPartida(partida) {
  const fin = partida.terminadaEn || Date.now();

  return {
    ganador: partida.ganador,
    motivoFin: partida.motivoFinalizacion || null,
    duracionSegundos: partida.iniciadaEn
      ? Math.max(0, Math.floor((fin - partida.iniciadaEn) / 1000))
      : 0,
    llavesRecogidas: partida.llaves.filter(Boolean).length,
    misiones: partida.misiones.map((mision) => ({ ...mision })),
    jugadores: partida.jugadores.map(serializarJugador),
  };
}

function finalizarPartida(
  partida,
  ganador = null,
  ahora = Date.now(),
  motivo = ganador ? "escapada" : "vidas-agotadas",
) {
  if (partida.terminada) return crearResumenPartida(partida);

  partida.terminada = true;
  partida.terminadaEn = ahora;
  partida.motivoFinalizacion = motivo;
  partida.ganador = ganador
    ? { id: ganador.id, nombre: ganador.nombre }
    : null;

  partida.jugadores.forEach((jugador) => {
    otorgarRecompensa(jugador, "Participación", 0, 10);

    if (ganador?.id === jugador.id) {
      otorgarRecompensa(jugador, "Escapaste de la mansión", 100, 75);
      desbloquearLogro(jugador, "primera-escapada", "Primera escapada");

      if (jugador.llavesRecogidas === 3) {
        desbloquearLogro(jugador, "coleccionista", "Coleccionista de llaves");
      }

      if (jugador.vidasPerdidas === 0) {
        desbloquearLogro(jugador, "sin-un-rasguno", "Sin un rasguño");
      }
    }
  });

  return crearResumenPartida(partida);
}

function obtenerSlotDisponible(jugadores) {
  const slotsOcupados = new Set(jugadores.map((jugador) => jugador.slot));

  return mundo.playerSpawns.findIndex(
    (_, indice) => !slotsOcupados.has(indice),
  );
}

function colisionaConObstaculo(x, y, radioX = 10, radioY = radioX) {
  return mundo.collisions.some(
    ({ x: obstaculoX, y: obstaculoY, width, height }) =>
      x - radioX < obstaculoX + width &&
      x + radioX > obstaculoX &&
      y - radioY < obstaculoY + height &&
      y + radioY > obstaculoY,
  );
}

function trayectoColisiona(xInicial, yInicial, xFinal, yFinal) {
  const tramoColisiona = (desdeX, desdeY, hastaX, hastaY) => {
    const distancia = Math.hypot(hastaX - desdeX, hastaY - desdeY);
    const pasos = Math.max(1, Math.ceil(distancia / 4));

    for (let paso = 1; paso <= pasos; paso++) {
      const progreso = paso / pasos;
      const x = desdeX + (hastaX - desdeX) * progreso;
      const y = desdeY + (hastaY - desdeY) * progreso;
      if (colisionaConObstaculo(x, y, 10, 8)) return true;
    }

    return false;
  };

  return (
    tramoColisiona(xInicial, yInicial, xFinal, yInicial) ||
    tramoColisiona(xFinal, yInicial, xFinal, yFinal)
  );
}

function actualizarFantasma(partida, ahora = Date.now()) {
  const fantasma = partida.fantasma;
  if (!partida.iniciada || partida.terminada || !fantasma) return null;

  const delta = Math.min(Math.max(ahora - fantasma.ultimoMovimiento, 0), 100);
  fantasma.ultimoMovimiento = ahora;
  const jugadoresVivos = partida.jugadores.filter(
    (jugador) => !jugador.eliminado,
  );

  let objetivo = null;
  let distanciaObjetivo = mundo.ghostDetectionRadius;
  jugadoresVivos.forEach((jugador) => {
    const distancia = Math.hypot(jugador.x - fantasma.x, jugador.y - fantasma.y);
    if (distancia < distanciaObjetivo) {
      objetivo = jugador;
      distanciaObjetivo = distancia;
    }
  });

  const calcularPaso = (destino, velocidad) => {
    const dx = destino.x - fantasma.x;
    const dy = destino.y - fantasma.y;
    const distancia = Math.hypot(dx, dy);
    const desplazamiento = Math.min((velocidad * delta) / 1000, distancia);
    const movimientoX =
      distancia === 0 ? 0 : (dx / distancia) * desplazamiento;
    const movimientoY =
      distancia === 0 ? 0 : (dy / distancia) * desplazamiento;

    return {
      distancia,
      desplazamiento,
      movimientoX,
      movimientoY,
      x: fantasma.x + movimientoX,
      y: fantasma.y + movimientoY,
    };
  };

  const multiplicadorHumo =
    fantasma.debilitadoHasta > ahora ? 0.45 : 1;
  let destino = objetivo || mundo.ghostRoute[fantasma.puntoRuta];
  let paso = calcularPaso(
    destino,
    mundo.ghostSpeed * multiplicadorHumo * (objetivo ? 1.2 : 1),
  );

  if (colisionaConObstaculo(paso.x, paso.y, 8) && objetivo) {
    objetivo = null;
    destino = mundo.ghostRoute[fantasma.puntoRuta];
    paso = calcularPaso(destino, mundo.ghostSpeed * multiplicadorHumo);
  }
  fantasma.objetivoId = objetivo?.id || null;

  if (!colisionaConObstaculo(paso.x, paso.y, 8)) {
    fantasma.x = paso.x;
    fantasma.y = paso.y;
    fantasma.moviendose = paso.desplazamiento > 0;

    if (Math.abs(paso.movimientoX) > Math.abs(paso.movimientoY)) {
      fantasma.direccion = paso.movimientoX > 0 ? "derecha" : "izquierda";
    } else if (paso.desplazamiento > 0) {
      fantasma.direccion = paso.movimientoY > 0 ? "abajo" : "arriba";
    }

    if (!objetivo && paso.distancia < 5) {
      fantasma.puntoRuta =
        (fantasma.puntoRuta + 1) % mundo.ghostRoute.length;
    }
  } else {
    fantasma.moviendose = false;
  }

  return obtenerEstadoFantasma(partida.codigo);
}

// ==========================================
// CREAR UNA NUEVA PARTIDA
// ==========================================

function crearPartida(
  socketId,
  nombreJugador,
  tipoPersonaje,
  tipoPartida = "privada",
) {
  let codigo;

  // Evitamos generar códigos repetidos
  do {
    codigo = generarCodigo();
  } while (partidas.has(codigo));

  // Generamos las posiciones de las tres llaves
  const posicionesLlaves = generarPosicionesLlaves();
  const objetos = generarObjetosEspeciales(posicionesLlaves);

  // Guardamos la partida y su primer jugador
  partidas.set(codigo, {
    codigo,
    tipoPartida,

    jugadores: [crearJugador(socketId, nombreJugador, tipoPersonaje, 0)],

    iniciada: false,
    terminada: false,
    ganador: null,
    iniciadaEn: null,
    terminaEn: null,
    terminadaEn: null,
    motivoFinalizacion: null,
    siguienteEventoEn: null,
    eventoActivo: null,
    numeroEventos: 0,
    ultimoSegundoProgreso: -1,

    misiones: [
      {
        id: "llaves",
        nombre: "Caza de llaves",
        progreso: 0,
        objetivo: 3,
        completada: false,
      },
      {
        id: "supervivencia",
        nombre: "Sobrevivir a la mansión",
        progreso: 0,
        objetivo: DURACION_MISION_SUPERVIVENCIA,
        completada: false,
      },
    ],

    // Estado compartido de las llaves
    llaves: [false, false, false],

    // Posiciones compartidas de las llaves
    posicionesLlaves,
    objetos,

    fantasma: {
      x: mundo.ghostRoute[0].x,
      y: mundo.ghostRoute[0].y,
      direccion: "abajo",
      moviendose: false,
      puntoRuta: 1,
      ultimoMovimiento: Date.now(),
      debilitadoHasta: 0,
      objetivoId: null,
    },
  });

  console.log("Partida creada:", codigo);
  console.log("Posiciones de las llaves:", posicionesLlaves);

  return partidas.get(codigo);
}

// ==========================================
// UNIRSE A UNA PARTIDA MEDIANTE CÓDIGO
// ==========================================

function unirsePartida(codigo, socketId, nombreJugador, tipoPersonaje) {
  if (typeof codigo !== "string" || !/^[A-HJ-NP-Z2-9]{6}$/i.test(codigo)) {
    return {
      correcto: false,
      mensaje: "El código debe tener 6 caracteres válidos.",
    };
  }

  const partidaActual = [...partidas.values()].find((partida) =>
    partida.jugadores.some((jugador) => jugador.id === socketId),
  );
  if (partidaActual) {
    return {
      correcto: false,
      mensaje: "Ya estás en una partida.",
    };
  }

  const partida = partidas.get(codigo.toUpperCase());

  if (!partida) {
    return {
      correcto: false,
      mensaje: "La partida no existe.",
    };
  }

  if (partida.tipoPartida === "publica") {
    return {
      correcto: false,
      mensaje: "Esta es una partida pública. Utiliza Partida aleatoria.",
    };
  }

  if (partida.iniciada || partida.terminada) {
    return {
      correcto: false,
      mensaje: "La partida ya ha comenzado.",
    };
  }

  if (partida.jugadores.length >= MAX_JUGADORES) {
    return {
      correcto: false,
      mensaje: "La partida está llena.",
    };
  }

  if (partida.jugadores.some((jugador) => jugador.id === socketId)) {
    return {
      correcto: false,
      mensaje: "Ya estás en esta partida.",
    };
  }

  // Añadimos al jugador
  const slot = obtenerSlotDisponible(partida.jugadores);
  if (slot < 0) {
    return {
      correcto: false,
      mensaje: "La partida está llena.",
    };
  }
  partida.jugadores.push(
    crearJugador(socketId, nombreJugador, tipoPersonaje, slot),
  );

  return {
    correcto: true,
    partida,
  };
}

// ==========================================
// BUSCAR UNA PARTIDA PÚBLICA
// ==========================================

function buscarPartidaPublica(socketId, nombreJugador, tipoPersonaje) {
  const partidaActual = [...partidas.values()].find((partida) =>
    partida.jugadores.some((jugador) => jugador.id === socketId),
  );

  if (partidaActual) {
    return {
      correcto: false,
      mensaje: "Ya estás en una partida.",
    };
  }

  // Buscamos una partida pública disponible
  const partidaDisponible = [...partidas.values()].find((partida) => {
    return (
      partida.tipoPartida === "publica" &&
      !partida.iniciada &&
      !partida.terminada &&
      partida.jugadores.length < MAX_JUGADORES
    );
  });

  // Si encontramos una partida, añadimos al jugador
  if (partidaDisponible) {
    const slot = obtenerSlotDisponible(partidaDisponible.jugadores);
    if (slot < 0) {
      return {
        correcto: false,
        mensaje: "La partida está llena.",
      };
    }
    partidaDisponible.jugadores.push(
      crearJugador(socketId, nombreJugador, tipoPersonaje, slot),
    );

    return {
      correcto: true,
      partida: partidaDisponible,
      creada: false,
    };
  }

  // Si no encontramos ninguna, creamos una partida pública
  const nuevaPartida = crearPartida(
    socketId,
    nombreJugador,
    tipoPersonaje,
    "publica",
  );

  return {
    correcto: true,
    partida: nuevaPartida,
    creada: true,
  };
}

// ==========================================
// OBTENER UNA PARTIDA
// ==========================================

function obtenerPartida(codigo) {
  return partidas.get(codigo);
}

function obtenerEstadoFantasma(codigo) {
  const fantasma = partidas.get(codigo)?.fantasma;
  if (!fantasma) return null;

  return {
    x: fantasma.x,
    y: fantasma.y,
    direccion: fantasma.direccion,
    moviendose: fantasma.moviendose,
  };
}

function obtenerEstadoObjetos(codigo) {
  const objetos = partidas.get(codigo)?.objetos;
  if (!objetos) return [];

  return objetos.map((objeto) => ({ ...objeto }));
}

// ==========================================
// ACTUALIZAR POSICIÓN DE UN JUGADOR
// ==========================================

function actualizarPosicionJugador(
  codigo,
  socketId,
  x,
  y,
  direccion,
  moviendose,
) {
  const partida = partidas.get(codigo);

  if (!partidaEnCurso(partida)) {
    return null;
  }

  const jugador = partida.jugadores.find((jugador) => jugador.id === socketId);

  if (!jugador || jugador.eliminado) {
    return null;
  }

  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  if (
    !DIRECCIONES_VALIDAS.has(direccion) ||
    typeof moviendose !== "boolean" ||
    x < mundo.playerBounds.izquierda ||
    x > mundo.playerBounds.derecha ||
    y < mundo.playerBounds.arriba ||
    y > mundo.playerBounds.abajo
  ) {
    return null;
  }

  const ahora = Date.now();
  const tiempoTranscurrido = Math.min(
    ahora - jugador.ultimoMovimiento,
    1000,
  );
  const distanciaMaxima = (mundo.playerSpeed * tiempoTranscurrido) / 1000 + 20;
  if (Math.hypot(x - jugador.x, y - jugador.y) > distanciaMaxima) {
    return null;
  }

  if (trayectoColisiona(jugador.x, jugador.y, x, y)) return null;

  jugador.x = x;
  jugador.y = y;
  jugador.direccion = direccion;
  jugador.moviendose = moviendose;
  jugador.ultimoMovimiento = ahora;
  actualizarFantasma(partida, ahora);

  return jugador;
}

function registrarEvasionFantasma(codigo, socketId, ahora = Date.now()) {
  const partida = partidas.get(codigo);
  if (!partidaEnCurso(partida, ahora)) return null;

  const jugador = partida.jugadores.find((actual) => actual.id === socketId);
  if (!jugador || jugador.eliminado) return null;

  const fantasma = partida.fantasma;
  const distancia = Math.hypot(jugador.x - fantasma.x, jugador.y - fantasma.y);
  const estaEnPersecucion = fantasma.objetivoId === jugador.id;

  if (estaEnPersecucion) {
    if (jugador.persecucionFantasmaDesde === null) {
      jugador.persecucionFantasmaDesde = ahora;
    }
    return null;
  }

  if (
    jugador.persecucionFantasmaDesde === null ||
    distancia <= mundo.ghostDetectionRadius
  ) {
    return null;
  }

  const duracionPersecucion = ahora - jugador.persecucionFantasmaDesde;
  jugador.persecucionFantasmaDesde = null;
  if (duracionPersecucion < 3000 || jugador.evasionFantasmaPremiada) {
    return null;
  }

  jugador.evasionFantasmaPremiada = true;
  const recompensa = otorgarRecompensa(
    jugador,
    "Escapaste del fantasma",
    25,
    15,
  );
  desbloquearLogro(jugador, "escapista", "Escapista");

  return recompensa;
}

// ==========================================
// INICIAR UNA PARTIDA
// ==========================================

function iniciarPartida(codigo, socketId) {
  const partida = partidas.get(codigo);

  if (!partida) {
    return {
      correcto: false,
      mensaje: "La partida no existe.",
    };
  }

  if (partida.iniciada || partida.terminada) {
    return {
      correcto: false,
      mensaje: "La partida ya ha comenzado.",
    };
  }

  // Solamente el anfitrión puede iniciar
  if (!partida.jugadores[0] || partida.jugadores[0].id !== socketId) {
    return {
      correcto: false,
      mensaje: "Solo el anfitrión puede iniciar la partida.",
    };
  }

  if (partida.jugadores.length < 2) {
    return {
      correcto: false,
      mensaje: "Necesitas al menos 2 jugadores.",
    };
  }

  if (partida.jugadores.length > MAX_JUGADORES) {
    return {
      correcto: false,
      mensaje: "La partida admite un máximo de 4 jugadores.",
    };
  }

  partida.iniciada = true;
  partida.iniciadaEn = Date.now();
  partida.terminaEn = partida.iniciadaEn + DURACION_PARTIDA_MS;
  partida.siguienteEventoEn =
    partida.iniciadaEn + 35000 + Math.floor(Math.random() * 15000);
  partida.fantasma.ultimoMovimiento = partida.iniciadaEn;

  return {
    correcto: true,
    partida,
  };
}

function finalizarPartidaPorTiempo(codigo, ahora = Date.now()) {
  const partida = partidas.get(codigo);
  if (
    !partida ||
    !partida.iniciada ||
    partida.terminada ||
    !Number.isFinite(partida.terminaEn) ||
    ahora < partida.terminaEn
  ) {
    return null;
  }

  const resumen = finalizarPartida(
    partida,
    null,
    ahora,
    "tiempo-agotado",
  );
  return {
    codigo: partida.codigo,
    ganador: null,
    jugadores: partida.jugadores,
    motivo: "tiempo-agotado",
    mensaje: "Se agotaron los 2 minutos para escapar.",
    resumen,
  };
}

function partidaEnCurso(partida, ahora = Date.now()) {
  return Boolean(
    partida &&
      partida.iniciada &&
      !partida.terminada &&
      Number.isFinite(partida.terminaEn) &&
      ahora < partida.terminaEn,
  );
}

// ==========================================
// REGISTRAR ATAQUE DE UN FANTASMA
// ==========================================

function registrarAtaqueJugador(codigo, socketId) {
  const partida = partidas.get(codigo);

  if (!partidaEnCurso(partida)) {
    return null;
  }

  const jugador = partida.jugadores.find((jugador) => jugador.id === socketId);

  if (!jugador || jugador.eliminado) {
    return null;
  }

  actualizarFantasma(partida);
  if (
    Math.hypot(jugador.x - partida.fantasma.x, jugador.y - partida.fantasma.y) >
    mundo.ghostAttackRadius + 10
  ) {
    return null;
  }

  const ahora = Date.now();

  // Evitamos ataques demasiado seguidos
  if (ahora - jugador.ultimoAtaque < 3000) {
    return null;
  }

  jugador.ultimoAtaque = ahora;
  jugador.persecucionFantasmaDesde = null;
  jugador.vidas--;
  jugador.vidasPerdidas++;
  jugador.x = mundo.playerSpawns[jugador.slot].x;
  jugador.y = mundo.playerSpawns[jugador.slot].y;
  jugador.ultimoMovimiento = ahora;

  if (jugador.vidas <= 0) {
    jugador.vidas = 0;
    jugador.eliminado = true;
  }

  const derrota =
    partida.jugadores.length > 0 &&
    partida.jugadores.every((jugadorPartida) => jugadorPartida.eliminado);
  const resumen = derrota ? finalizarPartida(partida) : null;

  return {
    jugador,
    jugadores: partida.jugadores,
    derrota,
    resumen,
  };
}

// ==========================================
// REGISTRAR RECOGIDA DE UNA LLAVE
// ==========================================

function registrarRecogidaLlave(codigo, socketId, indiceLlave) {
  const partida = partidas.get(codigo);

  if (!partidaEnCurso(partida)) {
    return null;
  }

  const jugador = partida.jugadores.find((jugador) => jugador.id === socketId);

  if (!jugador || jugador.eliminado) {
    return null;
  }

  if (
    !Number.isInteger(indiceLlave) ||
    indiceLlave < 0 ||
    indiceLlave >= partida.llaves.length
  ) {
    return null;
  }

  // Comprobamos que la llave no se haya recogido antes
  if (partida.llaves[indiceLlave]) {
    return null;
  }

  const posicionLlave = partida.posicionesLlaves[indiceLlave];
  if (
    Math.hypot(jugador.x - posicionLlave.x, jugador.y - posicionLlave.y) >
    mundo.keyPickupRadius + 8
  ) {
    return null;
  }

  // Actualizamos el estado compartido
  partida.llaves[indiceLlave] = true;

  const totalLlaves = partida.llaves.filter(Boolean).length;
  jugador.llavesRecogidas++;
  const recompensas = [
    otorgarRecompensa(jugador, "Llave encontrada", 50, 25),
  ];
  const misionLlaves = partida.misiones.find(
    (mision) => mision.id === "llaves",
  );
  misionLlaves.progreso = totalLlaves;

  if (totalLlaves === misionLlaves.objetivo) {
    recompensas.push(
      ...completarMision(
        partida,
        "llaves",
        "Misión cooperativa: Caza de llaves",
        75,
        25,
      ),
    );
  }

  return {
    codigo: partida.codigo,
    llaves: [...partida.llaves],
    totalLlaves,
    recompensas,
    progreso: obtenerProgresoPartida(codigo),

    jugador: {
      id: jugador.id,
      nombre: jugador.nombre,
    },
  };
}

function registrarRecogidaObjeto(codigo, socketId, idObjeto) {
  const partida = partidas.get(codigo);
  if (!partidaEnCurso(partida)) return null;

  const jugador = partida.jugadores.find((actual) => actual.id === socketId);
  const objeto = partida.objetos.find((actual) => actual.id === idObjeto);
  if (!jugador || jugador.eliminado || !objeto || objeto.recogido) return null;

  if (
    Math.hypot(jugador.x - objeto.x, jugador.y - objeto.y) >
    mundo.keyPickupRadius + 10
  ) {
    return null;
  }

  if (objeto.tipo === "pocion" && jugador.vidas >= 3) return null;
  if (objeto.tipo === "bomba-humo" && jugador.bombaHumo > 0) return null;

  objeto.recogido = true;
  if (objeto.tipo === "pocion") {
    jugador.vidas = Math.min(3, jugador.vidas + 1);
  } else if (objeto.tipo === "bomba-humo") {
    jugador.bombaHumo = 1;
  } else {
    objeto.recogido = false;
    return null;
  }

  const recompensa = otorgarRecompensa(
    jugador,
    objeto.tipo === "pocion" ? "Poción encontrada" : "Bomba de humo encontrada",
    20,
    10,
  );

  return {
    jugador: serializarJugador(jugador),
    jugadores: partida.jugadores,
    objetos: obtenerEstadoObjetos(codigo),
    recompensas: [recompensa],
    progreso: obtenerProgresoPartida(codigo),
    tipo: objeto.tipo,
  };
}

function usarObjeto(codigo, socketId, ahora = Date.now()) {
  const partida = partidas.get(codigo);
  if (!partidaEnCurso(partida, ahora)) return null;

  const jugador = partida.jugadores.find((actual) => actual.id === socketId);
  if (!jugador || jugador.eliminado || jugador.bombaHumo < 1) return null;

  jugador.bombaHumo = 0;
  partida.fantasma.debilitadoHasta = ahora + 9000;

  return {
    jugador: serializarJugador(jugador),
    fantasma: obtenerEstadoFantasma(codigo),
    duracionMs: 9000,
  };
}

// ==========================================
// REGISTRAR VICTORIA
// ==========================================

function registrarVictoriaPartida(codigo, socketId) {
  const partida = partidas.get(codigo);

  if (!partida || !partida.iniciada || partida.terminada) {
    return null;
  }

  if (Date.now() >= partida.terminaEn) {
    return finalizarPartidaPorTiempo(codigo);
  }

  if (!partidaEnCurso(partida)) return null;

  // Es necesario recoger las tres llaves
  if (!partida.llaves.every(Boolean)) {
    return null;
  }

  const jugador = partida.jugadores.find((jugador) => jugador.id === socketId);

  if (!jugador || jugador.eliminado) {
    return null;
  }

  if (
    Math.hypot(
      jugador.x - mundo.exit.x,
      jugador.y - mundo.exit.y,
    ) > mundo.exit.radius + 10
  ) {
    return null;
  }

  const resumen = finalizarPartida(partida, jugador);

  return {
    codigo: partida.codigo,
    ganador: partida.ganador,
    jugadores: partida.jugadores,
    motivo: "escapada",
    resumen,
  };
}

function actualizarProgresoPartida(codigo, ahora = Date.now()) {
  const partida = partidas.get(codigo);
  if (!partidaEnCurso(partida, ahora)) return null;

  const segundos = Math.min(
    DURACION_MISION_SUPERVIVENCIA,
    Math.floor((ahora - partida.iniciadaEn) / 1000),
  );
  if (segundos <= partida.ultimoSegundoProgreso) return null;

  partida.ultimoSegundoProgreso = segundos;
  const mision = partida.misiones.find(
    (misionActual) => misionActual.id === "supervivencia",
  );
  mision.progreso = segundos;

  const recompensas =
    segundos >= mision.objetivo
      ? completarMision(
          partida,
          "supervivencia",
          "Misión cooperativa: Sobrevivir a la mansión",
          50,
          25,
        )
      : [];

  return {
    progreso: obtenerProgresoPartida(codigo),
    recompensas,
  };
}

function intentarEventoMansion(codigo, ahora = Date.now()) {
  const partida = partidas.get(codigo);
  if (!partidaEnCurso(partida, ahora)) return null;

  if (partida.eventoActivo && ahora < partida.eventoActivo.finalizaEn) {
    return null;
  }
  partida.eventoActivo = null;

  if (ahora < partida.siguienteEventoEn) return null;

  const llavesPendientes = partida.llaves
    .map((recogida, indice) => (recogida ? -1 : indice))
    .filter((indice) => indice !== -1);
  const tiempoTranscurrido = ahora - partida.iniciadaEn;
  const debeDarPista =
    llavesPendientes.length > 0 &&
    tiempoTranscurrido >= 90000 &&
    Math.random() < 0.65;
  const eventosDisponibles = EVENTOS_MANSION.filter(
    (evento) => evento.tipo !== "pista-llave" || llavesPendientes.length > 0,
  );
  const evento = debeDarPista
    ? EVENTOS_MANSION.find((actual) => actual.tipo === "pista-llave")
    : eventosDisponibles[Math.floor(Math.random() * eventosDisponibles.length)];

  partida.numeroEventos++;
  partida.eventoActivo = {
    id: `${partida.codigo}-${partida.numeroEventos}`,
    tipo: evento.tipo,
    mensaje: evento.mensaje,
    duracionMs: evento.duracionMs,
    iniciadoEn: ahora,
    finalizaEn: ahora + evento.duracionMs,
  };

  if (evento.tipo === "pista-llave") {
    const indice = llavesPendientes[
      Math.floor(Math.random() * llavesPendientes.length)
    ];
    partida.eventoActivo.llave = {
      indice,
      ...partida.posicionesLlaves[indice],
    };
  }

  const llavesRecogidas = partida.llaves.filter(Boolean).length;
  const intervalo = Math.max(25000, 45000 - llavesRecogidas * 5000);
  partida.siguienteEventoEn =
    partida.eventoActivo.finalizaEn +
    intervalo +
    Math.floor(Math.random() * 10000);

  return { ...partida.eventoActivo };
}

// ==========================================
// ELIMINAR UN JUGADOR DE SU PARTIDA
// ==========================================

function eliminarJugadorPartida(codigo, socketId) {
  const partida = partidas.get(codigo);

  if (!partida) return null;

  const indice = partida.jugadores.findIndex(
    (jugador) => jugador.id === socketId,
  );

  if (indice === -1) return null;

  const jugador = partida.jugadores[indice];

  partida.jugadores.splice(indice, 1);

  // Si no quedan jugadores, eliminamos la partida
  if (partida.jugadores.length === 0) {
    partidas.delete(codigo);

    return {
      jugador,
      partida: null,
    };
  }

  return {
    jugador,
    partida,
  };
}

// ==========================================
// EXPORTAR LAS FUNCIONES
// ==========================================

module.exports = {
  crearPartida,
  unirsePartida,
  buscarPartidaPublica,
  obtenerPartida,
  iniciarPartida,
  finalizarPartidaPorTiempo,
  actualizarPosicionJugador,
  obtenerEstadoFantasma,
  eliminarJugadorPartida,
  registrarAtaqueJugador,
  registrarVictoriaPartida,
  registrarRecogidaLlave,
  obtenerProgresoPartida,
  actualizarProgresoPartida,
  intentarEventoMansion,
  registrarEvasionFantasma,
  obtenerEstadoObjetos,
  registrarRecogidaObjeto,
  usarObjeto,
};
