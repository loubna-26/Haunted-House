import Phaser from "phaser";
import crearControlSonidoGlobal, {
  conectarSonidosInterfaz,
} from "../audio/ControlSonidoGlobal.js";
import { navegarEscena } from "../utils/BrowserNavigation.js";

const interpolarColor = (colorInicio, colorFin, progreso) => {
  const inicio = Phaser.Display.Color.IntegerToColor(colorInicio);
  const fin = Phaser.Display.Color.IntegerToColor(colorFin);
  const rojo = Phaser.Math.Linear(inicio.red, fin.red, progreso);
  const verde = Phaser.Math.Linear(inicio.green, fin.green, progreso);
  const azul = Phaser.Math.Linear(inicio.blue, fin.blue, progreso);

  return Phaser.Display.Color.GetColor(rojo, verde, azul);
};

const rellenarPoligono = (grafico, puntos, color, alpha = 1) => {
  grafico
    .fillStyle(color, alpha)
    .fillPoints(
      puntos.map(([x, y]) => new Phaser.Geom.Point(x, y)),
      true,
      true,
    );
};

export default class WelcomeScene extends Phaser.Scene {
  constructor() {
    super("WelcomeScene");
    this.ventanas = [];
    this.estrellas = [];
    this.particulas = [];
    this.fantasmas = [];
    this.brumas = [];
    this.iniciando = false;
  }

  create() {
    conectarSonidosInterfaz(this);
    this.cameras.main.setBackgroundColor("#151327");
    this.fondo = this.add.graphics().setDepth(0);
    this.crearCasa();
    this.crearElementosAnimados();
    this.crearTextos();
    this.crearBotonInicio();
    this.crearControlSonido();
    this.adaptarPantalla();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.adaptarPantalla, this);
    this.events.once("shutdown", () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.adaptarPantalla, this);
    });
  }

  crearCasa() {
    this.casa = this.add.container(0, 0).setDepth(8);
    const arquitectura = this.add.graphics();

    arquitectura.fillStyle(0x100e1d, 1).fillRoundedRect(-500, -210, 1000, 220, 8);
    arquitectura.fillStyle(0x191528, 1).fillRect(-185, -300, 370, 300);
    arquitectura.fillStyle(0x21182f, 1).fillRect(-475, -205, 290, 205);
    arquitectura.fillStyle(0x21182f, 1).fillRect(185, -205, 290, 205);

    rellenarPoligono(
      arquitectura,
      [
        [-225, -285],
        [0, -398],
        [225, -285],
        [202, -258],
        [-202, -258],
      ],
      0x342440,
    );
    rellenarPoligono(
      arquitectura,
      [
        [-198, -282],
        [0, -378],
        [198, -282],
        [183, -267],
        [-183, -267],
      ],
      0x241a35,
    );
    rellenarPoligono(
      arquitectura,
      [
        [-505, -195],
        [-340, -292],
        [-158, -195],
        [-176, -174],
        [-487, -174],
      ],
      0x30213e,
    );
    rellenarPoligono(
      arquitectura,
      [
        [158, -195],
        [340, -292],
        [505, -195],
        [487, -174],
        [176, -174],
      ],
      0x30213e,
    );

    arquitectura.fillStyle(0x161323, 1).fillRect(-445, -300, 86, 108);
    arquitectura.fillStyle(0x161323, 1).fillRect(359, -300, 86, 108);
    rellenarPoligono(
      arquitectura,
      [
        [-462, -296],
        [-402, -350],
        [-342, -296],
      ],
      0x493253,
    );
    rellenarPoligono(
      arquitectura,
      [
        [342, -296],
        [402, -350],
        [462, -296],
      ],
      0x493253,
    );

    arquitectura.fillStyle(0x171424, 1).fillRect(-520, -12, 1040, 22);
    arquitectura.fillStyle(0x49334d, 1).fillRect(-505, -21, 1010, 8);
    arquitectura.fillStyle(0x33243f, 1).fillRect(-190, -12, 380, 12);
    arquitectura.fillStyle(0x61465a, 0.65).fillRect(-176, -286, 352, 8);
    arquitectura.fillStyle(0x61465a, 0.6).fillRect(-464, -196, 278, 7);
    arquitectura.fillStyle(0x61465a, 0.6).fillRect(186, -196, 278, 7);

    arquitectura.fillStyle(0x49334d, 1).fillRoundedRect(-58, -151, 116, 151, 40);
    arquitectura.fillStyle(0x100e1a, 1).fillRoundedRect(-47, -139, 94, 139, 35);
    arquitectura.fillStyle(0x5c3b38, 1).fillRoundedRect(-40, -132, 80, 132, 31);
    arquitectura.fillStyle(0x342039, 0.9).fillRect(-2, -127, 4, 127);
    arquitectura.fillStyle(0x332440, 0.8).fillRect(-39, -74, 78, 4);
    arquitectura.fillStyle(0xf0c675, 1).fillCircle(27, -67, 5);
    arquitectura.fillStyle(0x31203b, 1).fillRect(-77, -10, 154, 12);
    arquitectura.fillStyle(0x6a4b59, 0.7).fillRect(-62, -17, 124, 5);

    arquitectura.fillStyle(0x291e36, 1).fillRect(-153, -246, 18, 245);
    arquitectura.fillStyle(0x291e36, 1).fillRect(135, -246, 18, 245);
    arquitectura.fillStyle(0x6d4d5a, 0.5).fillRect(-171, -246, 342, 5);
    arquitectura.fillStyle(0xf1d28c, 0.26).fillCircle(0, -322, 20);
    this.casa.add(arquitectura);

    this.crearVentana(-120, -226, 45, 70);
    this.crearVentana(120, -226, 45, 70);
    this.crearVentana(-118, -130, 44, 66);
    this.crearVentana(118, -130, 44, 66);
    this.crearVentana(-399, -241, 37, 64);
    this.crearVentana(-284, -220, 40, 61);
    this.crearVentana(-399, -126, 37, 59);
    this.crearVentana(-284, -119, 40, 55);
    this.crearVentana(399, -241, 37, 64);
    this.crearVentana(284, -220, 40, 61);
    this.crearVentana(399, -126, 37, 59);
    this.crearVentana(284, -119, 40, 55);

    this.crearArbol(-535, -18, 0.9);
    this.crearArbol(535, -18, 0.9);
    this.crearArbol(-470, 0, 0.66);
    this.crearArbol(470, 0, 0.66);
  }

  crearVentana(x, y, ancho, alto) {
    const marco = this.add.graphics();
    marco
      .fillStyle(0x0d0c18, 1)
      .fillRoundedRect(x - ancho / 2 - 5, y - alto / 2 - 5, ancho + 10, alto + 10, 5);
    this.casa.add(marco);

    const luz = this.add.rectangle(x, y, ancho, alto, 0xf3bd65, 0.78);
    this.casa.add(luz);
    this.ventanas.push(luz);

    const divisiones = this.add.graphics();
    divisiones
      .fillStyle(0x30213b, 0.95)
      .fillRect(x - 2, y - alto / 2, 4, alto)
      .fillRect(x - ancho / 2, y - 2, ancho, 4);
    this.casa.add(divisiones);
  }

  crearArbol(x, y, escala) {
    const arbol = this.add.graphics();
    arbol.fillStyle(0x171323, 1).fillRect(-8, -80, 16, 86);
    arbol.fillStyle(0x171323, 1).fillCircle(-20, -69, 25);
    arbol.fillStyle(0x171323, 1).fillCircle(18, -87, 30);
    arbol.fillStyle(0x171323, 1).fillCircle(0, -119, 29);
    arbol.fillStyle(0x171323, 1).fillCircle(-31, -108, 22);
    arbol.setPosition(x, y).setScale(escala);
    this.casa.add(arbol);
  }

  crearElementosAnimados() {
    this.estrellas = Array.from({ length: 76 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.55,
      radio: Phaser.Math.FloatBetween(0.7, 2.1),
      alpha: Phaser.Math.FloatBetween(0.22, 0.8),
    }));

    this.estrellasAnimadas = Array.from({ length: 18 }, (_, indice) => {
      const estrella = this.add
        .circle(0, 0, Phaser.Math.FloatBetween(1, 2.4), 0xffe6b2, 0.3)
        .setDepth(2);
      this.tweens.add({
        targets: estrella,
        alpha: { from: 0.15, to: Phaser.Math.FloatBetween(0.55, 0.95) },
        duration: Phaser.Math.Between(900, 2200),
        delay: indice * 75,
        repeat: -1,
        yoyo: true,
      });
      return {
        objeto: estrella,
        x: Math.random(),
        y: Math.random() * 0.54,
      };
    });

    this.particulas = Array.from({ length: 27 }, (_, indice) => {
      const particula = this.add
        .circle(0, 0, Phaser.Math.FloatBetween(1.2, 2.6), 0xf2d99c, 0.5)
        .setDepth(16);
      return {
        objeto: particula,
        x: Math.random(),
        y: Phaser.Math.FloatBetween(0.42, 0.96),
        altura: Phaser.Math.FloatBetween(24, 76),
        duracion: Phaser.Math.Between(2600, 5200),
        retraso: indice * 85,
      };
    });

    this.fantasmas = [
      this.crearFantasma(0.16, 0.63, 0.86),
      this.crearFantasma(0.84, 0.55, 0.7),
    ];

    this.brumas = [
      this.crearBruma(0.7, 0.1, 0xbbb2d3),
      this.crearBruma(0.79, 0.14, 0xc3b9dd),
      this.crearBruma(0.63, 0.07, 0x9e9abf),
    ];

    this.ventanas.forEach((ventana, indice) => {
      this.tweens.add({
        targets: ventana,
        alpha: { from: 0.48, to: Phaser.Math.FloatBetween(0.72, 0.96) },
        duration: Phaser.Math.Between(1000, 2800),
        delay: indice * 90,
        repeat: -1,
        yoyo: true,
      });
    });
  }

  crearFantasma(x, y, escala) {
    const figura = this.add.graphics();
    figura.fillStyle(0xd9e6f4, 0.7);
    figura.fillCircle(0, -12, 15);
    figura.fillEllipse(0, 8, 32, 38);
    figura.fillPoints(
      [
        new Phaser.Geom.Point(-16, 11),
        new Phaser.Geom.Point(-10, 25),
        new Phaser.Geom.Point(-3, 12),
        new Phaser.Geom.Point(4, 26),
        new Phaser.Geom.Point(11, 12),
        new Phaser.Geom.Point(16, 20),
        new Phaser.Geom.Point(15, -1),
        new Phaser.Geom.Point(-15, -1),
      ],
      true,
      true,
    );
    figura.fillStyle(0x51466c, 0.75).fillCircle(-5, -14, 2.3);
    figura.fillStyle(0x51466c, 0.75).fillCircle(5, -14, 2.3);

    const fantasma = this.add
      .container(0, 0, [figura])
      .setDepth(14)
      .setAlpha(0.1);
    fantasma.setScale(escala);

    return { objeto: fantasma, x, y, escala };
  }

  crearBruma(y, opacidad, color) {
    const grafico = this.add.graphics();
    const contenedor = this.add.container(0, 0, [grafico]).setDepth(13);
    contenedor.setAlpha(opacidad);
    return { contenedor, grafico, y, color };
  }

  crearTextos() {
    this.resplandorTitulo = this.add
      .text(0, 0, "HAUNTED HOUSE", {
        fontFamily: "Georgia, serif",
        fontSize: "76px",
        color: "#e8b95f",
        fontStyle: "bold",
        stroke: "#261b35",
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setDepth(19)
      .setAlpha(0.24);

    this.titulo = this.add
      .text(0, 0, "HAUNTED HOUSE", {
        fontFamily: "Georgia, serif",
        fontSize: "72px",
        color: "#f6d988",
        fontStyle: "bold",
        stroke: "#20182f",
        strokeThickness: 6,
        shadow: {
          offsetX: 0,
          offsetY: 3,
          color: "#edbd68",
          blur: 16,
          fill: true,
        },
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.frasePrincipal = this.add
      .text(0, 0, "THREE KEYS. ONE WAY OUT. WILL YOU SURVIVE THE NIGHT?", {
        fontFamily: "Trebuchet MS, sans-serif",
        fontSize: "22px",
        color: "#fff1d2",
        fontStyle: "bold",
        align: "center",
        stroke: "#171426",
        strokeThickness: 4,
        wordWrap: { width: 1200 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.fraseSecundaria = this.add
      .text(0, 0, "Some doors should never be opened...", {
        fontFamily: "Georgia, serif",
        fontSize: "18px",
        color: "#d5c6e8",
        fontStyle: "italic",
        align: "center",
        stroke: "#171426",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: this.resplandorTitulo,
      alpha: { from: 0.12, to: 0.33 },
      duration: 2200,
      repeat: -1,
      yoyo: true,
    });
  }

  crearBotonInicio() {
    this.botonInicio = this.add.container(0, 0).setDepth(30);
    this.resplandorBoton = this.add
      .rectangle(0, 0, 370, 80, 0xe7bd70, 0.14)
      .setOrigin(0.5);
    this.fondoBoton = this.add
      .rectangle(0, 0, 344, 62, 0x594477, 1)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xf4d28e, 0.95);
    this.textoBoton = this.add
      .text(0, 0, "START YOUR NIGHT", {
        fontFamily: "Trebuchet MS, sans-serif",
        fontSize: "21px",
        color: "#fff3d4",
        fontStyle: "bold",
        stroke: "#352641",
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.botonInicio.add([
      this.resplandorBoton,
      this.fondoBoton,
      this.textoBoton,
    ]);

    this.fondoBoton.setInteractive({ useHandCursor: true });
    this.fondoBoton.on("pointerover", () => {
      this.fondoBoton.setFillStyle(0x8062a5);
      this.resplandorBoton.setAlpha(0.3);
      this.tweens.add({
        targets: this.botonInicio,
        scaleX: 1.045,
        scaleY: 1.045,
        duration: 190,
        ease: "Sine.Out",
      });
    });
    this.fondoBoton.on("pointerout", () => {
      this.fondoBoton.setFillStyle(0x594477);
      this.resplandorBoton.setAlpha(0.14);
      this.tweens.add({
        targets: this.botonInicio,
        scaleX: 1,
        scaleY: 1,
        duration: 190,
        ease: "Sine.Out",
      });
    });
    this.fondoBoton.on("pointerdown", () => this.iniciarJuego());

    this.tweens.add({
      targets: this.resplandorBoton,
      alpha: { from: 0.1, to: 0.23 },
      duration: 1800,
      repeat: -1,
      yoyo: true,
    });
  }

  crearControlSonido() {
    this.controlSonido = crearControlSonidoGlobal(this.sound?.context);
    this.audioAmbiente = this.controlSonido.audio;
    this.audioAmbiente.cambiarAmbiente("exploracion");
    if (!this.audioAmbiente.preferencias.silenciado) {
      this.audioAmbiente
        .activar()
        .then(() => this.controlSonido?.actualizar())
        .catch((error) => {
          console.warn(
            "El navegador requiere una interacción para reproducir la música:",
            error,
          );
        });
    }
  }

  iniciarJuego() {
    if (this.iniciando) return;
    this.iniciando = true;
    this.fondoBoton.disableInteractive();
    if (!this.audioAmbiente?.preferencias.silenciado) {
      this.audioAmbiente
        ?.activar()
        .then(() => this.controlSonido?.actualizar())
        .catch((error) => {
          console.error(
            "No se pudo activar el sonido al iniciar el juego:",
            error,
          );
        });
    }

    this.tweens.add({
      targets: this.botonInicio,
      scaleX: 0.96,
      scaleY: 0.96,
      duration: 120,
      yoyo: true,
    });

    this.cameras.main.once("camerafadeoutcomplete", () => {
      navegarEscena(this, "MenuScene");
    });
    this.time.delayedCall(150, () => {
      this.cameras.main.fadeOut(650, 8, 6, 18);
    });
  }

  adaptarPantalla() {
    const ancho = this.scale.width;
    const alto = this.scale.height;
    const centroX = ancho / 2;
    const pequeno = ancho < 680;

    this.dibujarFondo(ancho, alto, centroX);

    const escalaCasa = Math.min((ancho * 0.94) / 1040, (alto * 0.48) / 398);
    this.casa
      .setPosition(centroX, alto * 0.81)
      .setScale(escalaCasa);

    const tamTitulo = Phaser.Math.Clamp(ancho * 0.063, 30, 72);
    this.titulo
      .setPosition(centroX, alto * 0.105)
      .setFontSize(tamTitulo);
    this.resplandorTitulo
      .setPosition(centroX, alto * 0.105)
      .setFontSize(tamTitulo + 3);

    const frase = pequeno
      ? "THREE KEYS. ONE WAY OUT.\nWILL YOU SURVIVE THE NIGHT?"
      : "THREE KEYS. ONE WAY OUT. WILL YOU SURVIVE THE NIGHT?";
    const tamFrase = Phaser.Math.Clamp(ancho * 0.022, 11, 24);
    this.frasePrincipal
      .setText(frase)
      .setPosition(centroX, alto * (pequeno ? 0.205 : 0.215))
      .setFontSize(tamFrase)
      .setWordWrapWidth(Math.max(180, ancho - 36));
    this.fraseSecundaria
      .setPosition(centroX, alto * (pequeno ? 0.285 : 0.277))
      .setFontSize(Phaser.Math.Clamp(ancho * 0.016, 13, 18));

    this.botonInicio.setPosition(centroX, alto * (alto < 520 ? 0.865 : 0.91));
    const anchoBoton = Math.min(360, Math.max(160, ancho - 36));
    const altoBoton = Phaser.Math.Clamp(alto * 0.087, 52, 64);
    this.resplandorBoton.setSize(anchoBoton + 24, altoBoton + 18);
    this.fondoBoton.setSize(anchoBoton, altoBoton);
    this.textoBoton.setFontSize(Phaser.Math.Clamp(ancho * 0.019, 15, 21));

    this.estrellasAnimadas.forEach(({ objeto, x, y }) => {
      objeto.setPosition(x * ancho, y * alto);
    });

    this.particulas.forEach((particula) => {
      const objeto = particula.objeto;
      this.tweens.killTweensOf(objeto);
      objeto.setPosition(particula.x * ancho, particula.y * alto);
      this.tweens.add({
        targets: objeto,
        y: objeto.y - particula.altura,
        alpha: { from: 0.1, to: 0.72 },
        duration: particula.duracion,
        delay: particula.retraso,
        repeat: -1,
        yoyo: true,
      });
    });

    this.fantasmas.forEach(({ objeto, x, y, escala }) => {
      this.tweens.killTweensOf(objeto);
      const posicionY = y * alto;
      objeto.setPosition(x * ancho, posicionY).setScale(escala);
      this.tweens.add({
        targets: objeto,
        alpha: { from: 0.05, to: 0.34 },
        y: { from: posicionY, to: posicionY - 14 * escala },
        duration: Phaser.Math.Between(3000, 4100),
        repeat: -1,
        yoyo: true,
        delay: Phaser.Math.Between(500, 2200),
      });
    });
    this.actualizarBrumas(ancho, alto, centroX);
  }

  dibujarFondo(ancho, alto, centroX) {
    this.fondo.clear();
    const bandas = 32;
    for (let indice = 0; indice < bandas; indice++) {
      const progreso = indice / (bandas - 1);
      this.fondo
        .fillStyle(interpolarColor(0x111225, 0x453452, progreso), 1)
        .fillRect(0, (alto * indice) / bandas, ancho, alto / bandas + 1);
    }

    this.estrellas.forEach((estrella) => {
      this.fondo
        .fillStyle(0xffedc4, estrella.alpha)
        .fillCircle(estrella.x * ancho, estrella.y * alto, estrella.radio);
    });

    const radioLuna = Math.min(ancho, alto) * 0.105;
    const lunaX = ancho * 0.78;
    const lunaY = alto * 0.225;
    this.fondo.fillStyle(0xd9c7ff, 0.035).fillCircle(lunaX, lunaY, radioLuna * 2.1);
    this.fondo.fillStyle(0xd9c7ff, 0.07).fillCircle(lunaX, lunaY, radioLuna * 1.55);
    this.fondo.fillStyle(0xf1e6c6, 0.16).fillCircle(lunaX, lunaY, radioLuna * 1.2);
    this.fondo.fillStyle(0xf4e8c9, 0.94).fillCircle(lunaX, lunaY, radioLuna);
    this.fondo.fillStyle(0xd5c8ae, 0.28).fillCircle(
      lunaX - radioLuna * 0.32,
      lunaY - radioLuna * 0.22,
      radioLuna * 0.12,
    );
    this.fondo.fillStyle(0xd5c8ae, 0.22).fillCircle(
      lunaX + radioLuna * 0.29,
      lunaY + radioLuna * 0.3,
      radioLuna * 0.18,
    );

    rellenarPoligono(
      this.fondo,
      [
        [0, alto * 0.56],
        [ancho * 0.19, alto * 0.43],
        [ancho * 0.37, alto * 0.56],
        [ancho * 0.58, alto * 0.42],
        [ancho * 0.8, alto * 0.55],
        [ancho, alto * 0.44],
        [ancho, alto * 0.85],
        [0, alto * 0.85],
      ],
      0x201c39,
      0.62,
    );
    rellenarPoligono(
      this.fondo,
      [
        [0, alto * 0.69],
        [ancho * 0.2, alto * 0.59],
        [ancho * 0.42, alto * 0.69],
        [ancho * 0.66, alto * 0.57],
        [ancho, alto * 0.68],
        [ancho, alto],
        [0, alto],
      ],
      0x171625,
    );
    this.fondo.fillStyle(0x0d0e19, 0.65).fillRect(0, alto * 0.81, ancho, alto * 0.19);

    rellenarPoligono(
      this.fondo,
      [
        [centroX - ancho * 0.035, alto * 0.79],
        [centroX + ancho * 0.035, alto * 0.79],
        [centroX + ancho * 0.24, alto],
        [centroX - ancho * 0.24, alto],
      ],
      0x59415c,
      0.56,
    );
  }

  actualizarBrumas(ancho, alto, centroX) {
    this.brumas.forEach(({ contenedor, grafico, y, color }, indice) => {
      grafico.clear();
      const anchoBruma = ancho * (0.32 + indice * 0.025);
      for (let nube = -2; nube <= 2; nube++) {
        grafico
          .fillStyle(color, 0.11)
          .fillEllipse(
            nube * anchoBruma * 0.31,
            Math.sin(nube + indice) * alto * 0.012,
            anchoBruma * 0.78,
            alto * (0.085 + indice * 0.01),
          );
      }

      this.tweens.killTweensOf(contenedor);
      contenedor.setPosition(centroX - ancho * 0.16, alto * y);
      this.tweens.add({
        targets: contenedor,
        x: centroX + ancho * 0.16,
        duration: 15000 + indice * 2400,
        repeat: -1,
        yoyo: true,
        ease: "Sine.InOut",
      });
    });
  }
}
