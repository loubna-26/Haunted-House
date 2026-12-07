import Phaser from "phaser";

export default class CrearPartidaScene extends Phaser.Scene {
  constructor() {
    super("CrearPartidaScene");
  }

  create() {
    // Título de la pantalla
    this.add
      .text(400, 110, "CREAR PARTIDA", {
        fontSize: "42px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Texto explicativo
    this.add
      .text(400, 175, "Elige el tipo de partida:", {
        fontSize: "22px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Opción de partida privada
    this.crearOpcion(
      "PRIVADA",
      "Invita a tus amigos mediante un código.",
      290,
      () => {
        console.log("Crear partida privada");
        this.scene.start("SalaEsperaScene");
      },
    );

    // Opción de partida pública
    this.crearOpcion(
      "PÚBLICA",
      "Otros jugadores podrán encontrar tu partida.",
      410,
      () => {
        console.log("Crear partida pública");
      },
    );

    // Botón para regresar al menú
    this.crearBotonVolver();
  }

  // Método para crear las opciones de partida
  crearOpcion(titulo, descripcion, posicionY, accion) {
    // Fondo de la opción
    const fondo = this.add.rectangle(400, posicionY, 450, 90, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    // Título de la opción
    this.add
      .text(400, posicionY - 15, titulo, {
        fontSize: "25px",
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

    // Efectos al pasar el ratón
    fondo.on("pointerover", () => {
      fondo.setFillStyle(0x8062a5);
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(0x594477);
    });

    // Acción al pulsar
    fondo.on("pointerdown", accion);
  }

  // Método para crear el botón de volver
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
