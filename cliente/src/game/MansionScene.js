import Phaser from "phaser";
import Player from "./Player.js";
import Ghost from "./Ghost.js";

export default class MansionScene extends Phaser.Scene {
  constructor() {
    super("MansionScene");
  }

  // ======================================
  // CARGAR LOS RECURSOS
  // ======================================

  preload() {
    // Cargamos la imagen de la mansión
    this.load.image("mansion", "/assets/maps/mansion-reference.png");

    // Cargamos el spritesheet de la chica
    this.load.spritesheet("chica", "/assets/characters/player-girl.png", {
      frameWidth: 313,
      frameHeight: 313,
    });

    // Cargamos el spritesheet del fantasma
    this.load.spritesheet("ghost-direcciones", "/assets/characters/ghst.png", {
      frameWidth: 443,
      frameHeight: 221,
    });
  }

  // ======================================
  // CREAR LA ESCENA
  // ======================================

  create() {
    const ancho = this.scale.width;
    const alto = this.scale.height;

    // Fondo de la escena
    this.cameras.main.setBackgroundColor("#211b35");

    // Cargamos la imagen de la mansión
    const mansion = this.add.image(0, 0, "mansion");
    mansion.setOrigin(0, 0);

    // Calculamos la escala para mantener las proporciones
    const escala = Math.min(ancho / mansion.width, alto / mansion.height);

    mansion.setScale(escala);

    // Centramos la mansión en la pantalla
    mansion.setPosition(
      (ancho - mansion.displayWidth) / 2,
      (alto - mansion.displayHeight) / 2,
    );

    // ======================================
    // COLISIONES DE LA MANSIÓN
    // ======================================

    this.colisiones = [];

    // Función para crear obstáculos invisibles
    const crearColision = (x, y, ancho, alto) => {
      const obstaculo = new Phaser.Geom.Rectangle(
        mansion.x + x * escala,
        mansion.y + y * escala,
        ancho * escala,
        alto * escala,
      );

      this.colisiones.push(obstaculo);
    };

    // HABITACIÓN DEL PIANO
    crearColision(745, 95, 140, 115);

    // DORMITORIO
    crearColision(1175, 35, 155, 155);
    crearColision(1340, 155, 55, 55);

    // SALÓN
    crearColision(165, 415, 85, 75);
    crearColision(290, 415, 90, 75);
    crearColision(245, 450, 65, 50);
    crearColision(205, 335, 145, 65);

    // COMEDOR CENTRAL
    crearColision(660, 475, 215, 90);

    // COCINA
    crearColision(1170, 305, 190, 65);
    crearColision(1190, 440, 145, 80);

    // ALMACÉN
    crearColision(175, 650, 90, 110);
    crearColision(135, 650, 40, 100);
    crearColision(250, 735, 180, 90);

    // ======================================
    // LÍMITES DE MOVIMIENTO
    // ======================================

    this.limites = {
      izquierda: mansion.x + 30,
      derecha: mansion.x + mansion.displayWidth - 30,
      arriba: mansion.y + 30,
      abajo: mansion.y + mansion.displayHeight - 30,
    };

    // ======================================
    // MOSTRAR COLISIONES TEMPORALMENTE
    // ======================================

    this.debugColisiones = this.add.graphics();

    this.debugColisiones.lineStyle(2, 0xff0000, 1);
    this.debugColisiones.fillStyle(0xff0000, 0.25);

    this.colisiones.forEach((obstaculo) => {
      this.debugColisiones.fillRect(
        obstaculo.x,
        obstaculo.y,
        obstaculo.width,
        obstaculo.height,
      );

      this.debugColisiones.strokeRect(
        obstaculo.x,
        obstaculo.y,
        obstaculo.width,
        obstaculo.height,
      );
    });

    this.debugColisiones.setDepth(20);

    // ======================================
    // PISTAS MÁGICAS DE LAS LLAVES
    // ======================================

    this.llaves = [];

    // Creamos un pequeño brillo mágico
    const crearLlave = (x, y) => {
      // Calculamos la posición dentro de la mansión
      const posicionX = mansion.x + x * escala;
      const posicionY = mansion.y + y * escala;

      // Creamos un contenedor para los efectos
      const luz = this.add.container(posicionX, posicionY);

      // Halo dorado exterior
      const halo = this.add.circle(0, 0, 17, 0xffd76a, 0.12);

      // Brillo central
      const centro = this.add.circle(0, 0, 7, 0xffe6a0, 0.35);

      // Partículas pequeñas alrededor del brillo
      const particula1 = this.add.circle(-13, -9, 2, 0xffdf80, 0.7);
      const particula2 = this.add.circle(12, -11, 2, 0xffdf80, 0.6);
      const particula3 = this.add.circle(10, 12, 2, 0xffdf80, 0.7);
      const particula4 = this.add.circle(-11, 13, 1.5, 0xffdf80, 0.6);

      // Añadimos todos los elementos al contenedor
      luz.add([halo, centro, particula1, particula2, particula3, particula4]);

      // Colocamos el efecto por encima del mapa
      luz.setDepth(6);

      // Animación suave del brillo
      this.tweens.add({
        targets: luz,
        alpha: 0.4,
        scale: 1.25,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      // Guardamos la información de la llave
      this.llaves.push({
        x: posicionX,
        y: posicionY,
        recogida: false,
        pista: luz,
      });
    };

    // Posiciones de las tres llaves
    crearLlave(950, 240);
    crearLlave(1320, 250);
    crearLlave(1400, 550);

    // ======================================
    // CREAR EL JUGADOR
    // ======================================

    this.jugador = new Player(
      this,
      ancho / 2,
      mansion.y + 430 * escala,
      "chica",
    );

    // Guardamos la posición inicial del jugador
    this.posicionInicialJugador = {
      x: this.jugador.sprite.x,
      y: this.jugador.sprite.y,
    };

    // ======================================
    // SISTEMA DE VICTORIA
    // ======================================

    // La partida todavía no ha terminado
    this.partidaTerminada = false;

    // La posición inicial será también la zona de salida
    this.zonaSalida = {
      x: this.posicionInicialJugador.x,
      y: this.posicionInicialJugador.y,
    };

    // Indicamos dónde está la salida
    this.textoSalida = this.add.text(
      this.zonaSalida.x,
      this.zonaSalida.y - 55,
      "SALIDA",
      {
        fontSize: "16px",
        color: "#ffe6a0",
        fontStyle: "bold",
        backgroundColor: "#40334e",
        padding: { x: 8, y: 5 },
      },
    );

    this.textoSalida.setOrigin(0.5);
    this.textoSalida.setDepth(10);

    // Tiempo de protección después de ser atrapado
    this.invulnerableHasta = 0;

    // ======================================
    // CONTADOR DE LLAVES
    // ======================================

    this.llavesRecogidas = 0;

    this.textoLlaves = this.add.text(
      this.scale.width - 35,
      25,
      "🔑 Llaves: 0/3",
      {
        fontSize: "22px",
        color: "#ffe6a0",
        fontStyle: "bold",
        backgroundColor: "#40334e",
        padding: {
          x: 15,
          y: 10,
        },
      },
    );

    this.textoLlaves.setOrigin(1, 0);
    this.textoLlaves.setScrollFactor(0);
    this.textoLlaves.setDepth(30);

    // ======================================
    // BOTÓN PARA VOLVER AL MENÚ
    // ======================================

    const botonVolver = this.add.text(25, 25, "← VOLVER AL MENÚ", {
      fontSize: "18px",
      color: "#f5d77a",
      fontStyle: "bold",
      backgroundColor: "#40334e",
      padding: {
        x: 12,
        y: 10,
      },
    });

    botonVolver.setScrollFactor(0);
    botonVolver.setDepth(30);

    botonVolver.setInteractive({
      useHandCursor: true,
    });

    botonVolver.on("pointerdown", () => {
      this.scene.start("MenuScene");
    });

    // ======================================
    // RUTA DEL FANTASMA
    // ======================================

    // Definimos los puntos de paso por las zonas libres
    const rutaFantasma = [
      // COMEDOR CENTRAL
      { x: 760, y: 390 },
      { x: 610, y: 390 },
      { x: 500, y: 390 },

      // CONEXIÓN HACIA EL SALÓN
      { x: 500, y: 300 },
      { x: 400, y: 300 },

      // SALÓN
      { x: 400, y: 390 },
      { x: 400, y: 520 },

      // REGRESO AL PASILLO CENTRAL
      { x: 500, y: 520 },
      { x: 500, y: 650 },

      // ALMACÉN
      { x: 400, y: 700 },
      { x: 400, y: 800 },

      // PASILLO INFERIOR
      { x: 600, y: 800 },
      { x: 760, y: 800 },

      // ZONA INFERIOR DERECHA
      { x: 950, y: 800 },
      { x: 1100, y: 800 },

      // COCINA
      { x: 1100, y: 520 },
      { x: 1100, y: 390 },

      // REGRESO AL COMEDOR
      { x: 950, y: 390 },
      { x: 760, y: 390 },
    ];

    // Convertimos las coordenadas del mapa
    // en coordenadas reales de pantalla
    const rutaEscalada = rutaFantasma.map((punto) => ({
      x: mansion.x + punto.x * escala,
      y: mansion.y + punto.y * escala,
    }));

    // Creamos el fantasma siguiendo la ruta
    this.fantasma = new Ghost(
      this,
      rutaEscalada[0].x,
      rutaEscalada[0].y,
      rutaEscalada,
    );
  }

  // ======================================
  // RECOGER LAS LLAVES
  // ======================================

  comprobarRecogidaLlaves() {
    this.llaves.forEach((llave) => {
      if (!llave.recogida) {
        // Calculamos la distancia entre el jugador y la llave
        const distancia = Phaser.Math.Distance.Between(
          this.jugador.sprite.x,
          this.jugador.sprite.y,
          llave.x,
          llave.y,
        );

        // Si el jugador está suficientemente cerca
        if (distancia < 35) {
          // Marcamos la llave como recogida
          llave.recogida = true;

          // Eliminamos su efecto luminoso
          llave.pista.destroy();

          // Aumentamos el contador
          this.llavesRecogidas++;

          // Actualizamos el texto
          this.textoLlaves.setText(`🔑 Llaves: ${this.llavesRecogidas}/3`);

          console.log("¡Has recogido una llave!");
        }
      }
    });
  }

  // ======================================
  // COMPROBAR CONTACTO CON EL FANTASMA
  // ======================================

  comprobarContactoFantasma(time) {
    if (!this.jugador || !this.fantasma) {
      return;
    }

    // Evitamos que el fantasma atrape continuamente al jugador
    if (time < this.invulnerableHasta) {
      return;
    }

    // Calculamos la distancia entre ambos personajes
    const distancia = Phaser.Math.Distance.Between(
      this.jugador.sprite.x,
      this.jugador.sprite.y,
      this.fantasma.sprite.x,
      this.fantasma.sprite.y,
    );

    // Si están suficientemente cerca
    if (distancia < 25) {
      // Devolvemos al jugador a su posición inicial
      this.jugador.sprite.setPosition(
        this.posicionInicialJugador.x,
        this.posicionInicialJugador.y,
      );

      // Activamos un periodo de protección de 2 segundos
      this.invulnerableHasta = time + 2000;

      console.log("¡El fantasma te ha atrapado!");
    }
  }

  // ======================================
  // COMPROBAR SI EL JUGADOR HA GANADO
  // ======================================

  comprobarVictoria() {
    // Solo podemos ganar cuando tenemos las 3 llaves
    if (this.llavesRecogidas < 3 || this.partidaTerminada) {
      return;
    }

    // Calculamos la distancia hasta la salida
    const distancia = Phaser.Math.Distance.Between(
      this.jugador.sprite.x,
      this.jugador.sprite.y,
      this.zonaSalida.x,
      this.zonaSalida.y,
    );

    // Si el jugador llega a la salida, gana
    if (distancia < 55) {
      this.mostrarVictoria();
    }
  }

  // ======================================
  // MOSTRAR PANTALLA DE VICTORIA
  // ======================================

  mostrarVictoria() {
    // Marcamos la partida como terminada
    this.partidaTerminada = true;

    // Detenemos las animaciones de los personajes
    this.jugador.sprite.anims.stop();
    this.fantasma.sprite.anims.stop();

    // Fondo oscuro para destacar el mensaje
    const fondo = this.add.rectangle(
      this.scale.width / 2,
      this.scale.height / 2,
      this.scale.width,
      this.scale.height,
      0x000000,
      0.75,
    );

    fondo.setScrollFactor(0);
    fondo.setDepth(50);

    // Mensaje principal de victoria
    const titulo = this.add.text(
      this.scale.width / 2,
      this.scale.height / 2 - 70,
      "¡HAS ESCAPADO!",
      {
        fontSize: "42px",
        color: "#ffe6a0",
        fontStyle: "bold",
      },
    );

    titulo.setOrigin(0.5);
    titulo.setScrollFactor(0);
    titulo.setDepth(51);

    // Mensaje secundario
    const mensaje = this.add.text(
      this.scale.width / 2,
      this.scale.height / 2,
      "Has conseguido las 3 llaves y escapado de la mansión.",
      {
        fontSize: "18px",
        color: "#ffffff",
        align: "center",
      },
    );

    mensaje.setOrigin(0.5);
    mensaje.setScrollFactor(0);
    mensaje.setDepth(51);

    // Botón para volver al menú
    const boton = this.add.text(
      this.scale.width / 2,
      this.scale.height / 2 + 85,
      "VOLVER AL MENÚ",
      {
        fontSize: "20px",
        color: "#211b35",
        backgroundColor: "#ffe6a0",
        padding: { x: 20, y: 12 },
        fontStyle: "bold",
      },
    );

    boton.setOrigin(0.5);
    boton.setScrollFactor(0);
    boton.setDepth(51);

    boton.setInteractive({ useHandCursor: true });

    boton.on("pointerdown", () => {
      this.scene.start("MenuScene");
    });
  }

  // ======================================
  // ACTUALIZAR EL JUEGO
  // ======================================

  update(time, delta) {
    // Si la partida ha terminado, no seguimos actualizando
    if (this.partidaTerminada) {
      return;
    }

    // Actualizamos el movimiento del jugador
    if (this.jugador) {
      this.jugador.update(delta, this.limites, this.colisiones);

      // Comprobamos si recoge alguna llave
      this.comprobarRecogidaLlaves();
    }

    // Actualizamos el movimiento del fantasma
    if (this.fantasma) {
      this.fantasma.update(delta);
    }

    // Comprobamos si el fantasma atrapa al jugador
    this.comprobarContactoFantasma(time);

    // Comprobamos si el jugador ha llegado a la salida
    this.comprobarVictoria();
  }
}
