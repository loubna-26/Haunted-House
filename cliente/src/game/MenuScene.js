import Phaser from "phaser";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }

  create() {
    // Fondo del menú
    this.cameras.main.setBackgroundColor("#211b35");

    // Creamos los elementos del menú
    this.titulo = this.add
      .text(0, 0, "HAUNTED HOUSE", {
        fontSize: "58px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.subtitulo = this.add
      .text(0, 0, "¿Conseguirás escapar de la mansión?", {
        fontSize: "22px",
        color: "#d6c9ef",
      })
      .setOrigin(0.5);

    // Creamos los botones y guardamos sus elementos
    this.botones = [];

    this.crearBoton("CREAR PARTIDA", () => {
      this.scene.start("CrearPartidaScene");
    });

    this.crearBoton("UNIRSE A PARTIDA", () => {
      this.scene.start("UnirsePartidaScene");
    });

    this.crearBoton("CÓMO JUGAR", () => {
      this.scene.start("ComoJugarScene");
    });

    this.crearBoton("EXPLORAR MANSIÓN", () => {
      this.scene.start("MansionScene");
    });

    this.mensajeInferior = this.add
      .text(0, 0, "La mansión esconde muchos secretos...", {
        fontSize: "17px",
        color: "#c9b9df",
      })
      .setOrigin(0.5);

    // Colocamos todos los elementos según el tamaño actual
    this.adaptarPantalla();

    // Detectamos cuando cambia el tamaño de la ventana
    this.scale.on(Phaser.Scale.Events.RESIZE, this.adaptarPantalla, this);

    // Eliminamos el evento cuando abandonamos el menú
    this.events.once("shutdown", () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.adaptarPantalla, this);
    });
  }

  // Método para crear los botones
  crearBoton(texto, accion) {
    // Fondo del botón
    const fondo = this.add.rectangle(0, 0, 320, 60, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    // Texto del botón
    const etiqueta = this.add
      .text(0, 0, texto, {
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

    // Guardamos los elementos para poder recolocarlos
    this.botones.push({
      fondo,
      etiqueta,
    });
  }

  // Adaptamos los elementos a las dimensiones de la pantalla
  adaptarPantalla() {
    const ancho = this.scale.width;
    const alto = this.scale.height;

    // Centro de la pantalla
    const centroX = ancho / 2;

    // Limitamos el ancho de los botones
    const anchoBoton = Math.min(380, ancho * 0.75);

    // Calculamos el tamaño de los textos
    const tamTitulo = Phaser.Math.Clamp(ancho * 0.065, 28, 58);

    const tamSubtitulo = Phaser.Math.Clamp(ancho * 0.025, 13, 22);

    // Calculamos las posiciones verticales
    const espacioTitulo = alto * 0.14;
    const espacioSubtitulo = alto * 0.22;

    // Título
    this.titulo.setPosition(centroX, espacioTitulo).setFontSize(tamTitulo);

    // Subtítulo
    this.subtitulo
      .setPosition(centroX, espacioSubtitulo)
      .setFontSize(tamSubtitulo);

    // Calculamos el espacio disponible para los botones
    const inicioBotones = alto * 0.36;
    const espacioBotones = Math.min(78, alto * 0.115);

    const altoBoton = Phaser.Math.Clamp(alto * 0.09, 42, 60);

    const tamTextoBoton = Phaser.Math.Clamp(ancho * 0.024, 12, 21);

    // Colocamos los cuatro botones
    this.botones.forEach((boton, indice) => {
      const posicionY = inicioBotones + indice * espacioBotones;

      boton.fondo
        .setPosition(centroX, posicionY)
        .setSize(anchoBoton, altoBoton);

      boton.etiqueta.setPosition(centroX, posicionY).setFontSize(tamTextoBoton);
    });

    // Mensaje inferior
    this.mensajeInferior
      .setPosition(centroX, alto * 0.91)
      .setFontSize(Phaser.Math.Clamp(ancho * 0.02, 11, 17));
  }
}
