import Phaser from "phaser";

// Importamos la configuración general
import config from "./game/config.js";

import "./styles/main.css";

// Importamos la conexión con el servidor multijugador
import "./multiplayer/socket.js";

// Importamos todas las escenas
import MenuScene from "./game/MenuScene.js";
import CrearPartidaScene from "./game/CrearPartidaScene.js";
import UnirsePartidaScene from "./game/UnirsePartidaScene.js";
import CodigoInvitacionScene from "./game/CodigoInvitacionScene.js";
import SalaEsperaScene from "./game/SalaEsperaScene.js";
import ComoJugarScene from "./game/ComoJugarScene.js";
import MansionScene from "./game/MansionScene.js";
import ExplorarMansionScene from "./game/ExplorarMansionScene.js";

// Registramos todas las escenas del videojuego
config.scene = [
  MenuScene,
  CrearPartidaScene,
  UnirsePartidaScene,
  CodigoInvitacionScene,
  SalaEsperaScene,
  ComoJugarScene,
  MansionScene,
  ExplorarMansionScene,
];

// Iniciamos el videojuego
const game = new Phaser.Game(config);
