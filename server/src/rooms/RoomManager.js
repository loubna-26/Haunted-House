// Guardamos todas las partidas creadas
const partidas = new Map();

// Generamos un código aleatorio para cada partida
function generarCodigo() {
  const caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let codigo = "";

  // Creamos un código de 6 caracteres
  for (let i = 0; i < 6; i++) {
    const posicion = Math.floor(Math.random() * caracteres.length);
    codigo += caracteres[posicion];
  }

  return codigo;
}

// Creamos una nueva partida
function crearPartida(socketId, nombreJugador) {
  let codigo;

  // Comprobamos que el código no esté repetido
  do {
    codigo = generarCodigo();
  } while (partidas.has(codigo));

  // Guardamos la partida y su primer jugador
  partidas.set(codigo, {
    codigo: codigo,
    jugadores: [
      {
        id: socketId,
        nombre: nombreJugador,
        x: 400,
        y: 300,
      },
    ],
    iniciada: false,
  });

  return partidas.get(codigo);
}

// Permitimos que otro jugador se una a una partida
function unirsePartida(codigo, socketId, nombreJugador) {
  const partida = partidas.get(codigo.toUpperCase());

  // Comprobamos si existe la partida
  if (!partida) {
    return {
      correcto: false,
      mensaje: "La partida no existe.",
    };
  }

  // Comprobamos que no haya empezado
  if (partida.iniciada) {
    return {
      correcto: false,
      mensaje: "La partida ya ha comenzado.",
    };
  }

  // Limitamos la partida a al max de 4 jugadores
  if (partida.jugadores.length >= 4) {
    return {
      correcto: false,
      mensaje: "La partida está llena.",
    };
  }

  // Añadimos al nuevo jugador
  partida.jugadores.push({
    id: socketId,
    nombre: nombreJugador,
    x: 450,
    y: 300,
  });

  return {
    correcto: true,
    partida: partida,
  };
}

// Buscamos una partida mediante su código
function obtenerPartida(codigo) {
  return partidas.get(codigo);
}

// Exportamos las funciones para utilizarlas en otros archivos
module.exports = {
  crearPartida,
  unirsePartida,
  obtenerPartida,
};
