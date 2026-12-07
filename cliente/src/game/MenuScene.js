import Phaser from "phaser";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }

  create() {
    // Obtenemos las dimensiones actuales de la pantalla
    const ancho = this.scale.width;
    const alto = this.scale.height;

    // Calculamos el centro de la pantalla
    const centroX = ancho / 2;

    // Fondo del menú
    this.cameras.main.setBackgroundColor("#211b35");

    // Título del videojuego
    this.add
      .text(centroX, alto * 0.25, "HAUNTED HOUSE", {
        fontSize: "58px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Subtítulo
    this.add
      .text(centroX, alto * 0.33, "¿Conseguirás escapar de la mansión?", {
        fontSize: "22px",
        color: "#d6c9ef",
      })
      .setOrigin(0.5);

    // Botón para crear una partida
    this.crearBoton("CREAR PARTIDA", alto * 0.45, () => {
      this.scene.start("CrearPartidaScene");
    });

    // Botón para unirse a una partida
    this.crearBoton("UNIRSE A PARTIDA", alto * 0.55, () => {
      this.scene.start("UnirsePartidaScene");
    });

    // Botón de instrucciones
    this.crearBoton("CÓMO JUGAR", alto * 0.65, () => {
      this.scene.start("ComoJugarScene");
    });

    // Botón provisional para explorar el mapa
    this.crearBoton("EXPLORAR MANSIÓN", alto * 0.75, () => {
      this.scene.start("MansionScene");
    });

    // Mensaje inferior
    this.add
      .text(centroX, alto * 0.88, "La mansión esconde muchos secretos...", {
        fontSize: "17px",
        color: "#c9b9df",
      })
      .setOrigin(0.5);
  }

  // Método reutilizable para crear botones
  crearBoton(texto, posicionY, accion) {
    // Calculamos el centro horizontal de la pantalla
    const centroX = this.scale.width / 2;

    // Fondo del botón
    const fondo = this.add.rectangle(centroX, posicionY, 320, 60, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    // Texto del botón
    this.add
      .text(centroX, posicionY, texto, {
        fontSize: "21px",
        color: "#ffffff",
        fontStyle: "bold",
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
}
