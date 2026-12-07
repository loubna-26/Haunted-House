import Phaser from "phaser";

export default class UnirsePartidaScene extends Phaser.Scene {
  constructor() {
    super("UnirsePartidaScene");
  }

  create() {
    // Título de la pantalla
    this.add
      .text(400, 110, "UNIRSE A PARTIDA", {
        fontSize: "40px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Texto explicativo
    this.add
      .text(400, 175, "¿Cómo quieres jugar?", {
        fontSize: "22px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Opción para introducir un código
    this.crearOpcion(
      "PARTIDA PRIVADA",
      "Entra utilizando el código de un amigo.",
      290,
      () => {
        console.log("Introducir código de invitación");
        this.scene.start("CodigoInvitacionScene");
      },
    );

    // Opción para buscar una partida aleatoria
    this.crearOpcion(
      "PARTIDA ALEATORIA",
      "Busca otros jugadores disponibles.",
      410,
      () => {
        console.log("Buscar partida aleatoria");
      },
    );

    // Botón para volver al menú
    this.crearBotonVolver();
  }

  // Método reutilizable para crear las opciones
  crearOpcion(titulo, descripcion, posicionY, accion) {
    const fondo = this.add.rectangle(400, posicionY, 450, 90, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    // Título de la opción
    this.add
      .text(400, posicionY - 15, titulo, {
        fontSize: "24px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Descripción de la opción
    this.add
      .text(400, posicionY + 20, descripcion, {
        fontSize: "15px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Efecto al pasar el ratón
    fondo.on("pointerover", () => {
      fondo.setFillStyle(0x8062a5);
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(0x594477);
    });

    // Acción al pulsar
    fondo.on("pointerdown", accion);
  }

  // Método para regresar al menú principal
  crearBotonVolver() {
    const boton = this.add
      .text(400, 540, "← VOLVER AL MENÚ", {
        fontSize: "18px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    boton.setInteractive({ useHandCursor: true });

    boton.on("pointerdown", () => {
      this.scene.start("MenuScene");
    });
  }
}
