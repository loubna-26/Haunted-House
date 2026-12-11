// Importamos las funciones para gestionar las partidas
const { crearPartida, unirsePartida } = require("../rooms/roomManager");

// Configuramos las conexiones y los eventos de los jugadores
function configurarSockets(io) {
  // Detectamos cuando un jugador se conecta al servidor
  io.on("connection", (socket) => {
    console.log("Jugador conectado:", socket.id);

    // EVENTO 1: Crear una nueva partida
    socket.on("crear-partida", ({ nombre }) => {
      // Comprobamos el nombre y limitamos su longitud
      const nombreJugador = (nombre || "Jugador").trim().slice(0, 15);

      // Creamos la partida y añadimos al jugador
      const partida = crearPartida(socket.id, nombreJugador);

      // Introducimos al jugador en la sala de Socket.IO
      socket.join(partida.codigo);

      // Enviamos al creador el código de su partida
      socket.emit("partida-creada", {
        codigo: partida.codigo,
        jugadores: partida.jugadores,
      });

      // Avisamos a todos los jugadores de la sala
      io.to(partida.codigo).emit("jugadores-actualizados", {
        codigo: partida.codigo,
        jugadores: partida.jugadores,
      });

      console.log("Partida creada:", partida.codigo);
    });

    // EVENTO 2: Unirse a una partida existente
    socket.on("unirse-partida", ({ codigo, nombre }) => {
      // Comprobamos el nombre del jugador
      const nombreJugador = (nombre || "Jugador").trim().slice(0, 15);

      // Intentamos añadir al jugador a la partida
      const resultado = unirsePartida(codigo || "", socket.id, nombreJugador);

      // Si hay un error, avisamos al jugador
      if (!resultado.correcto) {
        socket.emit("error-partida", {
          mensaje: resultado.mensaje,
        });
        return;
      }

      // Guardamos la conexión del jugador en la sala
      socket.join(resultado.partida.codigo);

      // Actualizamos la lista de jugadores para toda la sala
      io.to(resultado.partida.codigo).emit("jugadores-actualizados", {
        codigo: resultado.partida.codigo,
        jugadores: resultado.partida.jugadores,
      });

      console.log(
        nombreJugador,
        "se ha unido a la partida:",
        resultado.partida.codigo,
      );
    });

    // EVENTO 3: Detectar cuando un jugador se desconecta
    socket.on("disconnect", () => {
      console.log("Jugador desconectado:", socket.id);
    });
  });
}

// Exportamos la configuración para utilizarla en index.js
module.exports = configurarSockets;
