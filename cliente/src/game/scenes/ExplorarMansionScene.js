import Phaser from "phaser";
import { volverEscena } from "../utils/BrowserNavigation.js";
import Player from "../entities/Player.js";
import mundo from "../../../../shared/gameWorld.json";
import { obtenerAudioAmbiente } from "../audio/AudioAmbiente.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";

export default class ExplorarMansionScene extends Phaser.Scene {
  constructor() {
    super("ExplorarMansionScene");

    this.jugador = null;
    this.mansion = null;
    this.colisiones = [];
  }

  preload() {
    // Cargar la imagen de la mansión
    this.load.image("mansion", "/assets/images/maps/mansion-reference.png");

    // Cargar los personajes
    this.load.spritesheet("chica", "/assets/images/characters/player-girl.png", {
      frameWidth: 313,
      frameHeight: 313,
    });

    this.load.spritesheet("chico", "/assets/images/characters/player-boy.png", {
      frameWidth: 313,
      frameHeight: 313,
    });
  }

  create() {
    conectarSonidosInterfaz(this);
    this.audioAmbiente = obtenerAudioAmbiente(this.sound?.context);
    this.audioAmbiente.detenerMusica();
    this.jugador = null;

    // ======================================
    // CONFIGURAR LAS CÁMARAS
    // ======================================

    this.camaraJuego = this.cameras.main;
    this.camaraJuego.setBackgroundColor("#211b35");

    // Creamos una segunda cámara para los botones y textos
    this.camaraInterfaz = this.cameras.add(
      0,
      0,
      this.scale.width,
      this.scale.height,
    );

    this.camaraInterfaz.setName("camaraInterfaz");
    this.camaraInterfaz.setZoom(1);
    this.camaraInterfaz.setScroll(0, 0);

    // ======================================
    // MOSTRAR LA MANSIÓN
    // ======================================

    this.mansion = this.add.image(0, 0, "mansion");

    this.mansion.setOrigin(0, 0);
    this.mansion.setDepth(0);

    this.anchoMapa = this.mansion.width;
    this.altoMapa = this.mansion.height;

    this.ajustarVista();

    // ======================================
    // CREAR COLISIONES
    // ======================================

    this.colisiones = mundo.collisions.map(
      ({ x, y, width, height }) =>
        new Phaser.Geom.Rectangle(x, y, width, height),
    );

    // Límites del mapa
    this.limites = { ...mundo.playerBounds };

    // ======================================
    // CREAR PERSONAJE
    // ======================================

    this.jugador = new Player(this, 768, 590, "chica", {
      nombre: "Exploradora",
      color: 0xb58be8,
      controlable: true,
      vidas: 3,
    });
    this.ajustarVista();

    // ======================================
    // BOTÓN VOLVER AL MENÚ
    // ======================================

    this.botonVolver = this.add.text(20, 20, "← VOLVER AL MENÚ", {
      fontSize: "18px",
      color: "#f5d77a",
      fontStyle: "bold",
      backgroundColor: "#40334e",
      padding: {
        x: 12,
        y: 10,
      },
    });

    this.botonVolver.setDepth(100);
    this.botonVolver.setInteractive({ useHandCursor: true });

    this.botonVolver.on("pointerdown", () => {
      volverEscena(this, "MenuScene");
    });

    // ======================================
    // TEXTO DE AYUDA
    // ======================================

    this.textoAyuda = this.add.text(20, 75, "WASD o flechas para moverte", {
      fontSize: "15px",
      color: "#ffffff",
      backgroundColor: "#40334e",
      padding: {
        x: 10,
        y: 7,
      },
    });

    this.textoAyuda.setDepth(100);

    // ======================================
    // SEPARAR EL MAPA DE LA INTERFAZ
    // ======================================

    // Elementos que pertenecen al mapa
    const elementosMundo = [
      this.mansion,
      this.jugador.sprite,
      this.jugador.indicadorColor,
      this.jugador.textoNombre,
      this.jugador.textoVidas,
    ];

    // Elementos que pertenecen a la interfaz
    const elementosInterfaz = [this.botonVolver, this.textoAyuda];

    // La cámara del juego no dibuja los botones
    this.camaraJuego.ignore(elementosInterfaz);

    // La cámara de interfaz no dibuja el mapa ni el personaje
    this.camaraInterfaz.ignore(elementosMundo);

    // Adaptar la interfaz al tamaño de pantalla
    this.ajustarInterfaz();

    // Escuchar cambios de tamaño
    this.scale.on("resize", this.ajustarVista, this);
    this.scale.on("resize", this.ajustarInterfaz, this);

    // Limpiar eventos al abandonar la escena
    this.events.once("shutdown", () => {
      if (this.camaraInterfaz) {
        this.cameras.remove(this.camaraInterfaz);
        this.camaraInterfaz = null;
      }

      this.scale.off("resize", this.ajustarVista, this);
      this.scale.off("resize", this.ajustarInterfaz, this);
    });
  }

  // ======================================
  // AJUSTAR EL MAPA A LA PANTALLA
  // ======================================

  ajustarVista() {
    if (!this.mansion) return;

    const ancho = this.scale.width;
    const alto = this.scale.height;

    const zoom = Math.min(
      1,
      ancho / this.anchoMapa,
      alto / this.altoMapa,
    );

    this.camaraJuego.setViewport(0, 0, ancho, alto);
    this.camaraJuego.stopFollow();
    this.camaraJuego.setZoom(zoom);
    this.camaraJuego.centerOn(this.anchoMapa / 2, this.altoMapa / 2);
  }

  // ======================================
  // AJUSTAR LOS BOTONES Y TEXTOS
  // ======================================

  ajustarInterfaz() {
    const ancho = this.scale.width;
    const alto = this.scale.height;

    // La cámara de interfaz siempre utiliza zoom 1
    this.camaraInterfaz.setViewport(0, 0, ancho, alto);
    this.camaraInterfaz.setZoom(1);
    this.camaraInterfaz.setScroll(0, 0);

    // Mantenemos los botones en la esquina superior izquierda
    this.botonVolver.setPosition(20, 20);
    this.textoAyuda.setPosition(20, 75);
  }

  // ======================================
  // ACTUALIZAR EL JUEGO
  // ======================================

  update(time, delta) {
    if (this.jugador) {
      this.jugador.update(delta, this.limites, this.colisiones);
    }
  }
}
