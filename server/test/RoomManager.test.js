const assert = require("node:assert/strict");
const test = require("node:test");
const mundo = require("../../shared/gameWorld.json");
const rooms = require("../src/rooms/RoomManager");

function crearSalaConJugadores(cantidad = 2, tipo = "privada") {
  const partida = rooms.crearPartida(
    `host-${Math.random()}`,
    "Anfitrión",
    "chica",
    tipo,
  );

  for (let indice = 1; indice < cantidad; indice++) {
    const resultado = rooms.unirsePartida(
      partida.codigo,
      `jugador-${indice}-${Math.random()}`,
      `Jugador ${indice}`,
      indice % 2 === 0 ? "chica" : "chico",
    );
    assert.equal(resultado.correcto, true);
  }

  return partida;
}

test("genera tres llaves accesibles y distintas dentro de las zonas", () => {
  for (let indice = 0; indice < 8; indice++) {
    const partida = rooms.crearPartida(
      `llaves-${indice}-${Math.random()}`,
      "Anfitrión",
      "chica",
    );

    assert.equal(partida.posicionesLlaves.length, 3);
    partida.posicionesLlaves.forEach((llave, indiceLlave) => {
      assert.equal(
        mundo.keyZones.some(
          (zona) =>
            llave.x >= zona.xMin &&
            llave.x <= zona.xMax &&
            llave.y >= zona.yMin &&
            llave.y <= zona.yMax,
        ),
        true,
      );
      assert.equal(
        mundo.collisions.some(
          (obstaculo) =>
            llave.x - 12 < obstaculo.x + obstaculo.width &&
            llave.x + 12 > obstaculo.x &&
            llave.y - 12 < obstaculo.y + obstaculo.height &&
            llave.y + 12 > obstaculo.y,
        ),
        false,
      );
      partida.posicionesLlaves.slice(indiceLlave + 1).forEach((otra) => {
        assert.ok(Math.hypot(llave.x - otra.x, llave.y - otra.y) >= 180);
      });
    });
  }
});

test("genera objetos en zonas transitables y alejados de las llaves", () => {
  for (let indice = 0; indice < 6; indice++) {
    const partida = rooms.crearPartida(
      `objetos-${indice}-${Math.random()}`,
      "Anfitrión",
      "chica",
    );

    assert.deepEqual(
      partida.objetos.map((objeto) => objeto.tipo).sort(),
      ["bomba-humo", "pocion"],
    );
    partida.objetos.forEach((objeto) => {
      assert.equal(objeto.recogido, false);
      assert.equal(
        mundo.collisions.some(
          (obstaculo) =>
            objeto.x - 12 < obstaculo.x + obstaculo.width &&
            objeto.x + 12 > obstaculo.x &&
            objeto.y - 12 < obstaculo.y + obstaculo.height &&
            objeto.y + 12 > obstaculo.y,
        ),
        false,
      );
      assert.ok(
        partida.posicionesLlaves.every(
          (llave) => Math.hypot(llave.x - objeto.x, llave.y - objeto.y) >= 120,
        ),
      );
    });
  }
});

test("valida ocupación, permisos de inicio y movimientos", () => {
  const partida = crearSalaConJugadores(4);
  const [anfitrion, invitado] = partida.jugadores;

  assert.equal(rooms.unirsePartida("INVALID", "nuevo", "Nuevo", "chica").correcto, false);
  assert.equal(
    rooms.unirsePartida(partida.codigo, anfitrion.id, "Anfitrión", "chica")
      .correcto,
    false,
  );
  assert.equal(
    rooms.unirsePartida(partida.codigo, "quinto", "Quinto", "chico").correcto,
    false,
  );
  assert.deepEqual(
    partida.jugadores.map((jugador) => jugador.slot),
    [0, 1, 2, 3],
  );
  assert.equal(new Set(partida.jugadores.map((jugador) => jugador.color)).size, 4);

  assert.equal(rooms.iniciarPartida(partida.codigo, invitado.id).correcto, false);
  assert.equal(rooms.iniciarPartida(partida.codigo, anfitrion.id).correcto, true);

  assert.equal(
    rooms.actualizarPosicionJugador(
      partida.codigo,
      anfitrion.id,
      Number.POSITIVE_INFINITY,
      anfitrion.y,
      "abajo",
      false,
    ),
    null,
  );
  assert.equal(
    rooms.actualizarPosicionJugador(
      partida.codigo,
      anfitrion.id,
      900,
      anfitrion.y,
      "abajo",
      false,
    ),
    null,
  );
  assert.equal(
    rooms.actualizarPosicionJugador(
      partida.codigo,
      anfitrion.id,
      anfitrion.x,
      anfitrion.y,
      "abajo",
      false,
    ),
    anfitrion,
  );

  anfitrion.x = 400;
  anfitrion.y = 390;
  anfitrion.ultimoMovimiento = Date.now() - 1000;
  assert.equal(
    rooms.actualizarPosicionJugador(
      partida.codigo,
      anfitrion.id,
      500,
      390,
      "derecha",
      true,
    ),
    null,
  );

  anfitrion.x = 400;
  anfitrion.y = 470;
  anfitrion.ultimoMovimiento = Date.now() - 1000;
  assert.equal(
    rooms.actualizarPosicionJugador(
      partida.codigo,
      anfitrion.id,
      500,
      470,
      "derecha",
      true,
    ),
    anfitrion,
  );
});

test("finaliza la partida cuando vence el límite compartido de dos minutos", () => {
  const partida = crearSalaConJugadores(2);
  const [anfitrion] = partida.jugadores;

  assert.equal(rooms.iniciarPartida(partida.codigo, anfitrion.id).correcto, true);
  assert.equal(partida.terminaEn - partida.iniciadaEn, 120000);
  assert.equal(
    rooms.finalizarPartidaPorTiempo(partida.codigo, partida.terminaEn - 1),
    null,
  );

  partida.terminaEn = Date.now() - 1;
  assert.equal(
    rooms.registrarRecogidaLlave(partida.codigo, anfitrion.id, 0),
    null,
  );

  const resultado = rooms.finalizarPartidaPorTiempo(
    partida.codigo,
    partida.terminaEn,
  );
  assert.equal(resultado.motivo, "tiempo-agotado");
  assert.equal(resultado.ganador, null);
  assert.equal(resultado.resumen.motivoFin, "tiempo-agotado");
  assert.equal(partida.terminada, true);
  assert.equal(
    rooms.finalizarPartidaPorTiempo(partida.codigo, partida.terminaEn + 1),
    null,
  );
});

test("valida proximidad para recoger llaves y escapar", () => {
  const partida = crearSalaConJugadores();
  const jugador = partida.jugadores[0];
  assert.equal(rooms.iniciarPartida(partida.codigo, jugador.id).correcto, true);

  const primeraLlave = partida.posicionesLlaves[0];
  assert.equal(rooms.registrarRecogidaLlave(partida.codigo, jugador.id, 0), null);
  assert.equal(rooms.registrarVictoriaPartida(partida.codigo, jugador.id), null);

  partida.posicionesLlaves.forEach((llave, indice) => {
    jugador.x = llave.x;
    jugador.y = llave.y;
    assert.ok(rooms.registrarRecogidaLlave(partida.codigo, jugador.id, indice));
  });

  jugador.x = mundo.exit.x;
  jugador.y = mundo.exit.y;
  const resultado = rooms.registrarVictoriaPartida(partida.codigo, jugador.id);
  assert.equal(resultado.ganador.id, jugador.id);
  assert.equal(partida.terminada, true);
  assert.equal(resultado.resumen.llavesRecogidas, 3);
  assert.equal(
    resultado.resumen.jugadores[0].logros.some(
      (logro) => logro.id === "primera-escapada",
    ),
    true,
  );
});

test("otorga recompensas de llave una sola vez y completa la misión cooperativa", () => {
  const partida = crearSalaConJugadores();
  const jugador = partida.jugadores[0];
  assert.equal(rooms.iniciarPartida(partida.codigo, jugador.id).correcto, true);

  const llave = partida.posicionesLlaves[0];
  jugador.x = llave.x;
  jugador.y = llave.y;
  const resultado = rooms.registrarRecogidaLlave(partida.codigo, jugador.id, 0);

  assert.equal(resultado.recompensas[0].puntos, 50);
  assert.equal(resultado.recompensas[0].xp, 25);
  assert.equal(jugador.puntos, 50);
  assert.equal(jugador.xp, 25);
  assert.equal(rooms.registrarRecogidaLlave(partida.codigo, jugador.id, 0), null);
  assert.equal(jugador.puntos, 50);
});

test("completa la misión de supervivencia y entrega su recompensa de equipo una vez", () => {
  const partida = crearSalaConJugadores();
  const jugador = partida.jugadores[0];
  assert.equal(rooms.iniciarPartida(partida.codigo, jugador.id).correcto, true);

  const progreso = rooms.actualizarProgresoPartida(
    partida.codigo,
    partida.iniciadaEn + 60000,
  );
  const mision = progreso.progreso.misiones.find(
    (actual) => actual.id === "supervivencia",
  );

  assert.equal(mision.completada, true);
  assert.equal(mision.progreso, 60);
  assert.equal(progreso.recompensas.length, 2);
  assert.equal(progreso.recompensas.every((recompensa) => recompensa.deEquipo), true);
  assert.equal(rooms.actualizarProgresoPartida(partida.codigo, partida.iniciadaEn + 61000), null);
});

test("recompensa una sola evasión tras una persecución validada", () => {
  const partida = crearSalaConJugadores();
  const jugador = partida.jugadores[0];
  assert.equal(rooms.iniciarPartida(partida.codigo, jugador.id).correcto, true);

  const ahora = Date.now();
  partida.fantasma.objetivoId = jugador.id;
  assert.equal(
    rooms.registrarEvasionFantasma(partida.codigo, jugador.id, ahora),
    null,
  );
  partida.fantasma.objetivoId = null;
  jugador.x = partida.fantasma.x + mundo.ghostDetectionRadius + 1;
  assert.equal(
    rooms.registrarEvasionFantasma(partida.codigo, jugador.id, ahora + 2999),
    null,
  );

  partida.fantasma.objetivoId = jugador.id;
  rooms.registrarEvasionFantasma(partida.codigo, jugador.id, ahora + 4000);
  rooms.registrarEvasionFantasma(partida.codigo, jugador.id, ahora + 8000);
  partida.fantasma.objetivoId = null;
  const recompensa = rooms.registrarEvasionFantasma(
    partida.codigo,
    jugador.id,
    ahora + 9000,
  );

  assert.equal(recompensa.puntos, 25);
  assert.equal(recompensa.xp, 15);
  assert.equal(
    jugador.logros.some((logro) => logro.id === "escapista"),
    true,
  );
  assert.equal(
    rooms.registrarEvasionFantasma(partida.codigo, jugador.id, ahora + 10000),
    null,
  );
});

test("valida objetos, limita su uso y aplica la bomba de humo en el servidor", () => {
  const partida = crearSalaConJugadores();
  const jugador = partida.jugadores[0];
  assert.equal(rooms.iniciarPartida(partida.codigo, jugador.id).correcto, true);

  const pocion = partida.objetos.find((objeto) => objeto.tipo === "pocion");
  jugador.x = pocion.x;
  jugador.y = pocion.y;
  assert.equal(rooms.registrarRecogidaObjeto(partida.codigo, jugador.id, pocion.id), null);
  jugador.vidas = 2;
  const resultadoPocion = rooms.registrarRecogidaObjeto(
    partida.codigo,
    jugador.id,
    pocion.id,
  );
  assert.equal(resultadoPocion.jugador.vidas, 3);
  assert.equal(resultadoPocion.objetos.find((objeto) => objeto.id === pocion.id).recogido, true);
  assert.equal(rooms.registrarRecogidaObjeto(partida.codigo, jugador.id, pocion.id), null);

  const bomba = partida.objetos.find((objeto) => objeto.tipo === "bomba-humo");
  jugador.x = bomba.x;
  jugador.y = bomba.y;
  assert.equal(
    rooms.registrarRecogidaObjeto(partida.codigo, jugador.id, bomba.id).jugador.bombaHumo,
    1,
  );
  assert.equal(rooms.usarObjeto(partida.codigo, jugador.id, 100000).duracionMs, 9000);
  assert.equal(partida.fantasma.debilitadoHasta, 109000);
  assert.equal(rooms.usarObjeto(partida.codigo, jugador.id, 100001), null);
});

test("emite eventos de mansión aleatorios respetando duración y espera", () => {
  const partida = crearSalaConJugadores();
  assert.equal(rooms.iniciarPartida(partida.codigo, partida.jugadores[0].id).correcto, true);
  const ahora = partida.iniciadaEn + 50000;
  partida.siguienteEventoEn = ahora;

  const evento = rooms.intentarEventoMansion(partida.codigo, ahora);
  assert.ok(["apagón", "niebla", "pista-llave"].includes(evento.tipo));
  assert.ok(evento.finalizaEn > ahora);
  if (evento.tipo === "pista-llave") {
    assert.ok(Number.isFinite(evento.llave.x));
    assert.ok(Number.isFinite(evento.llave.y));
  }
  assert.equal(rooms.intentarEventoMansion(partida.codigo, ahora + 1000), null);
});

test("termina en derrota cuando todos los jugadores pierden sus vidas", () => {
  const partida = crearSalaConJugadores();
  assert.equal(rooms.iniciarPartida(partida.codigo, partida.jugadores[0].id).correcto, true);

  const primerJugador = partida.jugadores[0];
  assert.equal(rooms.registrarAtaqueJugador(partida.codigo, primerJugador.id), null);

  partida.fantasma.ultimoMovimiento = Date.now() - 100;
  assert.equal(
    rooms.actualizarPosicionJugador(
      partida.codigo,
      primerJugador.id,
      primerJugador.x,
      primerJugador.y,
      "abajo",
      false,
    ),
    primerJugador,
  );
  assert.ok(partida.fantasma.y > mundo.ghostRoute[0].y);

  let resultado;
  partida.jugadores.forEach((jugador) => {
    for (let vida = 0; vida < 3; vida++) {
      partida.fantasma.x = jugador.x;
      partida.fantasma.y = jugador.y;
      jugador.ultimoAtaque = Date.now() - 3001;
      resultado = rooms.registrarAtaqueJugador(partida.codigo, jugador.id);
      assert.ok(resultado);
    }
  });

  assert.equal(resultado.derrota, true);
  assert.equal(partida.terminada, true);
  assert.equal(partida.jugadores.every((jugador) => jugador.eliminado), true);
});

test("el emparejamiento público evita duplicados y admite otras personas", () => {
  const anfitrionId = `publico-${Math.random()}`;
  const primera = rooms.buscarPartidaPublica(anfitrionId, "Anfitrión", "chica");
  assert.equal(primera.correcto, true);
  assert.equal(primera.creada, true);

  assert.equal(
    rooms.buscarPartidaPublica(anfitrionId, "Duplicado", "chico").correcto,
    false,
  );

  const segunda = rooms.buscarPartidaPublica(
    `invitado-${Math.random()}`,
    "Invitado",
    "chico",
  );
  assert.equal(segunda.creada, false);
  assert.equal(segunda.partida.codigo, primera.partida.codigo);
});

test("transfiere el anfitrión y elimina una sala vacía", () => {
  const partida = crearSalaConJugadores(3);
  const anfitrionAnterior = partida.jugadores[0];
  const anfitrionNuevo = partida.jugadores[1];

  assert.equal(
    rooms.eliminarJugadorPartida(partida.codigo, anfitrionAnterior.id).partida
      .jugadores[0].id,
    anfitrionNuevo.id,
  );
  assert.equal(
    rooms.iniciarPartida(partida.codigo, anfitrionNuevo.id).correcto,
    true,
  );

  rooms.eliminarJugadorPartida(partida.codigo, anfitrionNuevo.id);
  const ultimoJugador = partida.jugadores[0];
  assert.equal(
    rooms.eliminarJugadorPartida(partida.codigo, ultimoJugador.id).partida,
    null,
  );
  assert.equal(rooms.obtenerPartida(partida.codigo), undefined);
});
