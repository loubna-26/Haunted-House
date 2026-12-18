import Phaser from "phaser";
import { navegarEscena } from "../utils/BrowserNavigation.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";
import { obtenerAudioAmbiente } from "../audio/AudioAmbiente.js";

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super("MenuScene");
  }

  create() {
    conectarSonidosInterfaz(this);
    const audioAmbiente = obtenerAudioAmbiente(this.sound?.context);
    audioAmbiente.cambiarAmbiente("exploracion");
    audioAmbiente.iniciarMusica();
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
      navegarEscena(this, "CrearPartidaScene");
    });

    this.crearBoton("UNIRSE A PARTIDA", () => {
      navegarEscena(this, "UnirsePartidaScene");
    });

    this.crearBoton("CÓMO JUGAR", () => {
      navegarEscena(this, "ComoJugarScene");
    });

    // Ahora utilizamos una escena independiente para explorar
    this.crearBoton("EXPLORAR MANSIÓN", () => {
      navegarEscena(this, "ExplorarMansionScene");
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

    const centroX = ancho / 2;

    const anchoBoton = Math.min(380, ancho * 0.75);

    const tamTitulo = Phaser.Math.Clamp(ancho * 0.065, 28, 58);

    const tamSubtitulo = Phaser.Math.Clamp(ancho * 0.025, 13, 22);

    const espacioTitulo = alto * 0.14;
    const espacioSubtitulo = alto * 0.22;

    this.titulo.setPosition(centroX, espacioTitulo).setFontSize(tamTitulo);

    this.subtitulo
      .setPosition(centroX, espacioSubtitulo)
      .setFontSize(tamSubtitulo);

    const inicioBotones = alto * 0.36;
    const espacioBotones = Math.min(78, alto * 0.115);

    const altoBoton = Phaser.Math.Clamp(alto * 0.09, 42, 60);

    const tamTextoBoton = Phaser.Math.Clamp(ancho * 0.024, 12, 21);

    this.botones.forEach((boton, indice) => {
      const posicionY = inicioBotones + indice * espacioBotones;

      boton.fondo
        .setPosition(centroX, posicionY)
        .setSize(anchoBoton, altoBoton);

      boton.etiqueta.setPosition(centroX, posicionY).setFontSize(tamTextoBoton);
    });

    this.mensajeInferior
      .setPosition(centroX, alto * 0.91)
      .setFontSize(Phaser.Math.Clamp(ancho * 0.02, 11, 17));
  }
}
