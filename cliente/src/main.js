import Phaser from "phaser";

// Importamos la configuración general
import config from "./game/config.js";

// Importamos todas las escenas
import MenuScene from "./game/MenuScene.js";
import CrearPartidaScene from "./game/CrearPartidaScene.js";
import UnirsePartidaScene from "./game/UnirsePartidaScene.js";
import CodigoInvitacionScene from "./game/CodigoInvitacionScene.js";
import SalaEsperaScene from "./game/SalaEsperaScene.js";
import ComoJugarScene from "./game/ComoJugarScene.js";
import MansionScene from "./game/MansionScene.js";
import "./styles/main.css";

// Registramos todas las escenas
config.scene = [
  MenuScene,
  CrearPartidaScene,
  UnirsePartidaScene,
  CodigoInvitacionScene,
  SalaEsperaScene,
  ComoJugarScene,
  MansionScene,
];

// Iniciamos el videojuego
const game = new Phaser.Game(config);
