import Phaser from "phaser";

export default class SalaEsperaScene extends Phaser.Scene {
  constructor() {
    super("SalaEsperaScene");
  }

  create() {
    // Código provisional de nuestra partida
    const codigoPartida = "MANSION25";

    // Jugadores de ejemplo
    const jugadores = ["Jugador 1 (Anfitrión)", "Jugador 2"];

    // Título de la pantalla
    this.add
      .text(400, 65, "SALA DE ESPERA", {
        fontSize: "38px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Texto explicativo
    this.add
      .text(400, 115, "Comparte el código con tus amigos", {
        fontSize: "18px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Fondo del código
    this.add.rectangle(400, 185, 250, 55, 0xffffff);

    // Mostrar código
    this.add
      .text(400, 185, codigoPartida, {
        fontSize: "27px",
        color: "#594477",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Botón para copiar el código
    this.crearBoton("COPIAR CÓDIGO", 240, () => {
      // Copiar el código al portapapeles
      navigator.clipboard
        .writeText(codigoPartida)
        .then(() => {
          console.log("Código copiado correctamente");
        })
        .catch(() => {
          console.log("No se pudo copiar el código");
        });
    });

    // Mostrar cantidad de jugadores
    this.add
      .text(400, 310, "JUGADORES (" + jugadores.length + "/4)", {
        fontSize: "24px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Mostrar los jugadores conectados
    jugadores.forEach((jugador, indice) => {
      this.add
        .text(400, 355 + indice * 45, "👤 " + jugador, {
          fontSize: "19px",
          color: "#ffffff",
        })
        .setOrigin(0.5);
    });

    // Mostrar espacios disponibles
    for (let i = jugadores.length; i < 4; i++) {
      this.add
        .text(400, 355 + i * 45, "👻 Esperando jugador...", {
          fontSize: "17px",
          color: "#c9b9df",
        })
        .setOrigin(0.5);
    }

    // Botón para empezar la partida
    this.crearBoton("EMPEZAR PARTIDA", 530, () => {
      console.log("Iniciar partida");
    });

    // Botón para salir de la sala
    this.crearBoton("SALIR", 580, () => {
      this.scene.start("MenuScene");
    });
  }

  // Método reutilizable para crear botones
  crearBoton(texto, posicionY, accion) {
    const fondo = this.add.rectangle(400, posicionY, 230, 40, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    this.add
      .text(400, posicionY, texto, {
        fontSize: "17px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Efectos visuales del botón
    fondo.on("pointerover", () => {
      fondo.setFillStyle(0x8062a5);
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(0x594477);
    });

    // Ejecutar la acción
    fondo.on("pointerdown", accion);
  }
}
