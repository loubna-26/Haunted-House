import Phaser from "phaser";

// Configuración general del videojuego
const config = {
  type: Phaser.CANVAS,

  // El juego ocupará todo el espacio disponible
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },

  // Contenedor HTML del videojuego
  parent: "game",

  // Color de fondo
  backgroundColor: "#211b35",

  // Escenas disponibles
  scene: [],
};

export default config;
