import Phaser from "phaser";

// Importamos la configuración general
import config from "./game/config.js";

import "./styles/main.css";

// Importamos la conexión con el servidor multijugador
import "./multiplayer/socket.js";

// Importamos todas las escenas
import WelcomeScene from "./game/scenes/WelcomeScene.js";
import MenuScene from "./game/scenes/MenuScene.js";
import CrearPartidaScene from "./game/scenes/CrearPartidaScene.js";
import UnirsePartidaScene from "./game/scenes/UnirsePartidaScene.js";
import CodigoInvitacionScene from "./game/scenes/CodigoInvitacionScene.js";
import SalaEsperaScene from "./game/scenes/SalaEsperaScene.js";
import ComoJugarScene from "./game/scenes/ComoJugarScene.js";
import MansionScene from "./game/scenes/MansionScene.js";
import ExplorarMansionScene from "./game/scenes/ExplorarMansionScene.js";
import { configurarNavegacionNavegador } from "./game/utils/BrowserNavigation.js";

// Registramos todas las escenas del videojuego
config.scene = [
  WelcomeScene,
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
configurarNavegacionNavegador(game, "WelcomeScene");
