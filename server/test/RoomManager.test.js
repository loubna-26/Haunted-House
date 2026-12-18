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
