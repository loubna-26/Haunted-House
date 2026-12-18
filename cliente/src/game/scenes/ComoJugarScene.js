import Phaser from "phaser";
import { volverEscena } from "../utils/BrowserNavigation.js";
import centrarEscenaInterfaz from "../utils/centrarEscenaInterfaz.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";

export default class ComoJugarScene extends Phaser.Scene {
  constructor() {
    super("ComoJugarScene");
  }

  create() {
    conectarSonidosInterfaz(this);
    centrarEscenaInterfaz(this);

    // Título de la pantalla
    this.add
      .text(400, 75, "CÓMO JUGAR", {
        fontSize: "42px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Subtítulo
    this.add
      .text(400, 125, "¡Escapa de la mansión encantada!", {
        fontSize: "20px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Instrucciones del videojuego
    this.crearInstruccion(
      "1. MUÉVETE",
      "Utiliza WASD o las flechas para explorar.",
      210,
    );

    this.crearInstruccion(
      "2. ENCUENTRA LAS LLAVES",
      "Consigue las 3 llaves escondidas.",
      290,
    );

    this.crearInstruccion(
      "3. EVITA LOS FANTASMAS",
      "Ten cuidado para que no te atrapen.",
      370,
    );

    this.crearInstruccion(
      "4. ESCAPA",
      "Abre la salida y sé el primero en escapar.",
      450,
    );

    // Botón para volver al menú principal
    const botonVolver = this.add
      .text(400, 550, "← VOLVER AL MENÚ", {
        fontSize: "20px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    botonVolver.setInteractive({ useHandCursor: true });

    botonVolver.on("pointerdown", () => {
      volverEscena(this, "MenuScene");
    });
  }

  // Método para mostrar las instrucciones
  crearInstruccion(titulo, descripcion, posicionY) {
    this.add.text(180, posicionY, titulo, {
      fontSize: "21px",
      color: "#f5d77a",
      fontStyle: "bold",
    });

    this.add.text(180, posicionY + 32, descripcion, {
      fontSize: "17px",
      color: "#ffffff",
    });
  }
}
