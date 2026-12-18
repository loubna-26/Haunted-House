const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const { Server } = require("socket.io");
const { io: conectar } = require("../../cliente/node_modules/socket.io-client");
const configurarSockets = require("../src/sockets/gameSocket");
const rooms = require("../src/rooms/RoomManager");

function esperarEvento(socket, nombre) {
  return new Promise((resolve, reject) => {
    const temporizador = setTimeout(
      () => reject(new Error(`Tiempo de espera agotado para ${nombre}.`)),
      5000,
    );
    socket.once(nombre, (datos) => {
      clearTimeout(temporizador);
      resolve(datos);
    });
  });
}

test("sincroniza objetos, uso y eventos de mansión entre jugadores", async () => {
  const servidorHttp = http.createServer();
  const io = new Server(servidorHttp, {
    cors: { origin: "*" },
  });
  configurarSockets(io);

  await new Promise((resolve) => servidorHttp.listen(0, "127.0.0.1", resolve));
  const direccion = `http://127.0.0.1:${servidorHttp.address().port}`;
  const anfitrion = conectar(direccion, {
    transports: ["websocket"],
    reconnection: false,
  });
  const invitado = conectar(direccion, {
    transports: ["websocket"],
    reconnection: false,
  });

  try {
    await Promise.all([
      esperarEvento(anfitrion, "connect"),
      esperarEvento(invitado, "connect"),
    ]);

    const creadaPromise = esperarEvento(anfitrion, "partida-creada");
    anfitrion.emit("crear-partida", {
      nombre: "Anfitrión",
      tipo: "chica",
      tipoPartida: "privada",
    });
    const creada = await creadaPromise;

    const unidaPromise = esperarEvento(invitado, "partida-unida");
    invitado.emit("unirse-partida", {
      codigo: creada.codigo,
      nombre: "Invitado",
      tipo: "chico",
    });
    await unidaPromise;

    const anfitrionInicio = esperarEvento(anfitrion, "partida-iniciada");
    const invitadoInicio = esperarEvento(invitado, "partida-iniciada");
    anfitrion.emit("iniciar-partida", { codigo: creada.codigo });
    const [inicio, inicioRemoto] = await Promise.all([
      anfitrionInicio,
      invitadoInicio,
    ]);

    assert.equal(inicio.objetos.length, 2);
    assert.deepEqual(inicio.objetos, inicioRemoto.objetos);
    assert.equal(inicio.progreso.misiones.length, 2);
    assert.equal(inicio.duracionPartidaMs, 120000);
    assert.equal(inicio.terminaEn, inicioRemoto.terminaEn);
    assert.ok(inicio.fechaServidor <= inicio.terminaEn);
    assert.ok(inicio.terminaEn - inicio.fechaServidor <= 120000);

    const partida = rooms.obtenerPartida(creada.codigo);
    const jugador = partida.jugadores.find(
      (actual) => actual.id === anfitrion.id,
    );
    const bomba = partida.objetos.find(
      (objeto) => objeto.tipo === "bomba-humo",
    );
    jugador.x = bomba.x;
    jugador.y = bomba.y;

    const anfitrionRecogida = esperarEvento(anfitrion, "objetos-actualizados");
    const invitadoRecogida = esperarEvento(invitado, "objetos-actualizados");
    anfitrion.emit("recoger-objeto", { id: bomba.id });
    const [objetoActualizado, objetoRemoto] = await Promise.all([
      anfitrionRecogida,
      invitadoRecogida,
    ]);
    assert.equal(objetoActualizado.tipo, "bomba-humo");
    assert.equal(objetoActualizado.jugador.bombaHumo, 1);
    assert.deepEqual(objetoActualizado.objetos, objetoRemoto.objetos);

    const anfitrionUso = esperarEvento(anfitrion, "objeto-usado");
    const invitadoUso = esperarEvento(invitado, "objeto-usado");
    anfitrion.emit("usar-objeto");
    const [uso, usoRemoto] = await Promise.all([anfitrionUso, invitadoUso]);
    assert.equal(uso.duracionMs, 9000);
    assert.equal(uso.jugador.bombaHumo, 0);
    assert.equal(uso.fantasma.x, usoRemoto.fantasma.x);

    partida.siguienteEventoEn = Date.now() - 1;
    const anfitrionEvento = esperarEvento(anfitrion, "evento-mansion");
    const invitadoEvento = esperarEvento(invitado, "evento-mansion");
    anfitrion.emit("movimiento-jugador", {
      codigo: creada.codigo,
      x: jugador.x,
      y: jugador.y,
      direccion: "abajo",
      moviendose: false,
    });
    const [evento, eventoRemoto] = await Promise.all([
      anfitrionEvento,
      invitadoEvento,
    ]);
    assert.equal(evento.id, eventoRemoto.id);
    assert.equal(evento.tipo, eventoRemoto.tipo);
  } finally {
    anfitrion.disconnect();
    invitado.disconnect();
    await new Promise((resolve) => io.close(resolve));
  }
});
