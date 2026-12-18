import Phaser from "phaser";
import Player from "./Player.js";
import Ghost from "./Ghost.js";
import { socket } from "../multiplayer/socket.js";
import mundo from "../../../shared/gameWorld.json";

export default class MansionScene extends Phaser.Scene {
  constructor() {
    super("MansionScene");

    this.codigoPartida = "";
    this.jugadoresPartida = [];
    this.otrosJugadores = new Map();
    this.mansion = null;
    this.jugadoresVisuales = new Map();
    this.escalaCamara = 1;
    this.confirmacionAbierta = false;
    this.modoEspectador = false;
    this.llavesEstado = [false, false, false];
    this.reintentoEscaparHasta = 0;
  }

  init(datos) {
    this.codigoPartida = datos.codigo || "";
    this.jugadoresPartida = datos.jugadores || [];
    this.jugador = null;
    this.fantasma = null;
    this.confirmacionAbierta = false;
    this.modoEspectador = false;
    this.partidaTerminada = false;
    this.reintentoEscaparHasta = 0;
    this.ultimoEnvioMovimiento = 0;

    // Recibimos el estado compartido de las llaves
    this.llavesEstado = datos.llaves || [false, false, false];

    // Recibimos las posiciones aleatorias generadas por el servidor
    this.posicionesLlaves = datos.posicionesLlaves || [];
    this.estadoFantasma = datos.fantasma || null;

    console.log("Código de partida:", this.codigoPartida);
    console.log("Jugadores:", this.jugadoresPartida);
    console.log("Posiciones de las llaves:", this.posicionesLlaves);
  }

  preload() {
    this.load.image("mansion", "/assets/maps/mansion-reference.png");

    this.load.spritesheet("chica", "/assets/images/characters/player-girl.png", {
      frameWidth: 313,
      frameHeight: 313,
    });

    this.load.spritesheet("chico", "/assets/images/characters/player-boy.png", {
      frameWidth: 313,
      frameHeight: 313,
    });

    this.load.spritesheet("ghost-direcciones", "/assets/images/enemies/ghst.png", {
      frameWidth: 443,
      frameHeight: 221,
    });
  }

  create() {
    this.camaraJuego = this.cameras.main;
    this.camaraJuego.setBackgroundColor("#211b35");

    this.camaraInterfaz = this.cameras.add(
      0,
      0,
      this.scale.width,
      this.scale.height,
    );

    this.camaraInterfaz.setName("camaraInterfaz");
    this.camaraInterfaz.setZoom(1);
    this.camaraInterfaz.setScroll(0, 0);

    this.mansion = this.add.image(0, 0, "mansion");
    this.mansion.setOrigin(0, 0);
    this.mansion.setDepth(0);

    this.anchoMapa = this.mansion.width;
    this.altoMapa = this.mansion.height;

    this.ajustarVista();
    this.escucharCambiosPantalla();

    // COLISIONES
    this.colisiones = mundo.collisions.map(
      ({ x, y, width, height }) =>
        new Phaser.Geom.Rectangle(x, y, width, height),
    );

    this.limites = { ...mundo.playerBounds };

    // ======================================
    // LLAVES COMPARTIDAS Y ALEATORIAS
    // ======================================

    this.llaves = [];

    // Método para crear visualmente una llave
    const crearLlave = (x, y, indice) => {
      const luz = this.add.container(x, y);

      // Creamos el efecto luminoso
      const halo = this.add.circle(0, 0, 31, 0xffd76a, 0.28);
      const insignia = this.add
        .circle(0, 0, 20, 0x302442, 0.96)
        .setStrokeStyle(3, 0xffe6a0, 1);
      const icono = this.add.graphics();

      icono.lineStyle(4, 0xffd04c, 1);
      icono.strokeCircle(-6, -6, 7);
      icono.lineStyle(4, 0xffffc4, 1);
      icono.beginPath();
      icono.moveTo(-1, -1);
      icono.lineTo(11, 11);
      icono.strokePath();
      icono.beginPath();
      icono.moveTo(3, 4);
      icono.lineTo(0, 7);
      icono.moveTo(8, 9);
      icono.lineTo(5, 12);
      icono.strokePath();

      // Partículas decorativas
      const particula1 = this.add.circle(-13, -9, 2, 0xffdf80, 0.7);
      const particula2 = this.add.circle(12, -11, 2, 0xffdf80, 0.6);
      const particula3 = this.add.circle(10, 12, 2, 0xffdf80, 0.7);
      const particula4 = this.add.circle(-11, 13, 1.5, 0xffdf80, 0.6);

      luz.add([
        halo,
        insignia,
        icono,
        particula1,
        particula2,
        particula3,
        particula4,
      ]);

      luz.setDepth(6);

      // Animación del brillo
      this.tweens.add({
        targets: luz,
        alpha: 0.7,
        scale: 1.15,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      // Comprobamos si la llave ya se recogió
      const recogida = Boolean(this.llavesEstado[indice]);

      this.llaves.push({
        x,
        y,
        indice,
        recogida,
        solicitada: false,
        solicitudReintento: 0,
        pista: recogida ? null : luz,
      });

      // Si ya estaba recogida, no la mostramos
      if (recogida) {
        luz.destroy();
      }
    };

    // Comprobamos que el servidor haya enviado las tres posiciones
    if (
      !Array.isArray(this.posicionesLlaves) ||
      this.posicionesLlaves.length !== 3 ||
      !this.posicionesLlaves.every(
        (posicion) =>
          Number.isFinite(posicion.x) && Number.isFinite(posicion.y),
      )
    ) {
      console.error(
        "No se han recibido correctamente las posiciones de las llaves:",
        this.posicionesLlaves,
      );
    } else {
      // Creamos las tres llaves en las posiciones del servidor
      this.posicionesLlaves.forEach((posicion, indice) => {
        crearLlave(posicion.x, posicion.y, indice);
      });
    }

    // Calculamos las llaves recogidas
    this.llavesRecogidas = this.llavesEstado.filter(Boolean).length;

    // ======================================
    // CREAR JUGADORES
    // ======================================

    this.jugadoresVisuales = new Map();

    this.jugadoresPartida.forEach((datosJugador, indice) => {
      const posicion = mundo.playerSpawns[datosJugador.slot ?? indice];
      const esLocal = datosJugador.id === socket.id;

      const tipo = datosJugador.tipo || (indice % 2 === 0 ? "chica" : "chico");

      const personaje = new Player(
        this,
        datosJugador.x ?? posicion.x,
        datosJugador.y ?? posicion.y,
        tipo,
        {
        nombre: datosJugador.nombre,
        color: datosJugador.color ?? mundo.playerColors[indice],
        controlable: esLocal,
        vidas: datosJugador.vidas ?? 3,
        eliminado: datosJugador.eliminado ?? false,
        },
      );

      this.jugadoresVisuales.set(datosJugador.id, personaje);

      if (esLocal) {
        this.jugador = personaje;
      }
    });

    if (!this.jugador) {
      console.error("No se ha encontrado el jugador local:", socket.id);
      return;
    }

    this.posicionInicialJugador = {
      x: this.jugador.sprite.x,
      y: this.jugador.sprite.y,
    };
    this.ajustarVista();

    // ======================================
    // SALIDA EN LA PUERTA PRINCIPAL
    // ======================================

    this.partidaTerminada = false;

    // La puerta principal está en el centro de la parte inferior del mapa.
    // La imagen de la mansión mide 1536 x 1024 píxeles.
    this.zonaSalida = { x: mundo.exit.x, y: mundo.exit.y };

    this.textoSalida = this.add.text(
      this.zonaSalida.x,
      this.zonaSalida.y - 65,
      this.llavesRecogidas === 3
        ? "🚪 SALIDA DESBLOQUEADA"
        : "🔒 SALIDA BLOQUEADA",
      {
        fontSize: "18px",
        color: "#ffe6a0",
        fontStyle: "bold",
        backgroundColor: "#40334e",
        padding: { x: 10, y: 6 },
      },
    );

    this.textoSalida.setOrigin(0.5);
    this.textoSalida.setDepth(10);

    this.invulnerableHasta = 0;

    // CONTADOR COMPARTIDO
    this.textoLlaves = this.add.text(
      0,
      25,
      `🔑 Llaves: ${this.llavesRecogidas}/3`,
      {
        fontSize: "22px",
        color: "#ffe6a0",
        fontStyle: "bold",
        backgroundColor: "#40334e",
        padding: { x: 15, y: 10 },
      },
    );

    this.textoLlaves.setOrigin(1, 0);
    this.textoLlaves.setDepth(30);

    // BOTÓN VOLVER
    this.botonVolver = this.add.text(25, 25, "← VOLVER AL MENÚ", {
      fontSize: "18px",
      color: "#f5d77a",
      fontStyle: "bold",
      backgroundColor: "#40334e",
      padding: { x: 12, y: 10 },
    });

    this.botonVolver.setDepth(30);
    this.botonVolver.setInteractive({ useHandCursor: true });

    this.botonVolver.on("pointerdown", () => {
      this.mostrarConfirmacionSalida();
    });

    this.fantasma = new Ghost(
      this,
      this.estadoFantasma?.x ?? mundo.ghostRoute[0].x,
      this.estadoFantasma?.y ?? mundo.ghostRoute[0].y,
      mundo.ghostRoute,
    );
    if (this.estadoFantasma) {
      this.fantasma.actualizarRemoto(this.estadoFantasma);
    }

    this.recibirFantasma = (datos) => {
      this.fantasma?.actualizarRemoto(datos);
    };
    socket.on("fantasma-movido", this.recibirFantasma);

    // RECIBIR MOVIMIENTOS
    this.recibirMovimiento = (datos) => {
      const personaje = this.jugadoresVisuales.get(datos.id);

      if (personaje && !personaje.controlable) {
        personaje.actualizarRemoto(datos);
      }
    };

    socket.on("jugador-movido", this.recibirMovimiento);

    this.recibirMovimientoRechazado = (datos) => {
      if (!this.jugador || this.jugador.eliminado) return;

      this.jugador.sprite.setPosition(datos.x, datos.y);
      this.jugador.reproducirAnimacion(datos.direccion || "abajo", false);
      this.jugador.actualizarElementos();
    };
    socket.on("movimiento-rechazado", this.recibirMovimientoRechazado);

    // RECIBIR VIDAS
    this.recibirVidas = (datos) => {
      datos.jugadores.forEach((datosJugador) => {
        const personaje = this.jugadoresVisuales.get(datosJugador.id);

        if (personaje) {
          personaje.actualizarVidas(datosJugador.vidas);
          if (
            Number.isFinite(datosJugador.x) &&
            Number.isFinite(datosJugador.y)
          ) {
            personaje.sprite.setPosition(datosJugador.x, datosJugador.y);
            personaje.actualizarElementos();
          }
        }
      });
    };

    socket.on("vidas-actualizadas", this.recibirVidas);

    // ======================================
    // RECIBIR LLAVES DEL SERVIDOR
    // ======================================

    this.recibirLlaves = (datos) => {
      this.llavesEstado = datos.llaves;
      this.llavesRecogidas = datos.totalLlaves;

      this.textoLlaves.setText(`🔑 Llaves: ${this.llavesRecogidas}/3`);
      this.textoSalida.setText(
        this.llavesRecogidas === 3
          ? "🚪 SALIDA DESBLOQUEADA"
          : "🔒 SALIDA BLOQUEADA",
      );

      this.llaves.forEach((llave, indice) => {
        if (datos.llaves[indice] && !llave.recogida) {
          llave.recogida = true;
          llave.solicitada = false;

          if (llave.pista) {
            llave.pista.destroy();
            llave.pista = null;
          }
        }
      });

      console.log("Llaves compartidas:", this.llavesRecogidas, "/3");

      if (this.llavesRecogidas === 3) {
        this.mostrarNotificacion("¡Todas las llaves están recogidas!");
      }
    };

    socket.on("llaves-actualizadas", this.recibirLlaves);

    this.recibirRecogidaRechazada = (datos) => {
      const llave = this.llaves.find(
        (llaveActual) => llaveActual.indice === datos.indice,
      );
      if (llave && !llave.recogida) {
        llave.solicitada = false;
        llave.solicitudReintento = this.time.now + 500;
      }
    };
    socket.on("recogida-llave-rechazada", this.recibirRecogidaRechazada);

    this.recibirSalidaRechazada = () => {
      this.partidaTerminada = false;
      this.reintentoEscaparHasta = this.time.now + 500;
      this.mostrarNotificacion("Acércate más a la puerta para escapar.");
    };
    socket.on("salida-rechazada", this.recibirSalidaRechazada);

    // RECIBIR AVISOS DE DAÑO
    this.recibirDano = (datos) => {
      this.mostrarNotificacion(datos.mensaje);

      if (datos.id === socket.id && datos.eliminado) {
        this.mostrarModoEspectador();
      }
    };

    socket.on("jugador-recibio-dano", this.recibirDano);

    // NOTIFICAR SALIDA DE JUGADORES
    this.recibirSalidaJugador = (datos) => {
      this.mostrarNotificacion(datos.mensaje);

      if (datos.jugadores) {
        const idsActuales = datos.jugadores.map((jugador) => jugador.id);

        this.jugadoresVisuales.forEach((personaje, id) => {
          if (!idsActuales.includes(id)) {
            personaje.sprite.destroy();

            if (personaje.textoNombre) personaje.textoNombre.destroy();
            if (personaje.textoVidas) personaje.textoVidas.destroy();
            if (personaje.indicadorColor) personaje.indicadorColor.destroy();

            this.jugadoresVisuales.delete(id);
          }
        });
      }
    };

    socket.on("jugador-salio", this.recibirSalidaJugador);

    // RECIBIR RESULTADO DE LA PARTIDA
    this.recibirResultadoPartida = (datos) => {
      this.partidaTerminada = true;

      const soyGanador = datos.ganador?.id === socket.id;

      if (soyGanador) {
        this.mostrarResultadoPartida(
          "¡VICTORIA!",
          "¡Has conseguido escapar de la mansión!",
        );
      } else {
        this.mostrarResultadoPartida(
          "¡DERROTA!",
          datos.ganador
            ? `El ganador ha sido ${datos.ganador.nombre}.`
            : "Todos los jugadores han perdido sus vidas.",
        );
      }
    };

    socket.on("partida-terminada", this.recibirResultadoPartida);

    // SEPARAR MUNDO E INTERFAZ
    this.elementosInterfaz = [this.textoLlaves, this.botonVolver];

    this.elementosMundo = this.children.list.filter(
      (elemento) => !this.elementosInterfaz.includes(elemento),
    );

    this.camaraJuego.ignore(this.elementosInterfaz);
    this.camaraInterfaz.ignore(this.elementosMundo);

    this.ajustarElementosPantalla();

    // LIMPIAR EVENTOS
    this.events.once("shutdown", () => {
      if (this.camaraInterfaz) {
        this.cameras.remove(this.camaraInterfaz);
        this.camaraInterfaz = null;
      }

      socket.off("jugador-movido", this.recibirMovimiento);
      socket.off("movimiento-rechazado", this.recibirMovimientoRechazado);
      socket.off("fantasma-movido", this.recibirFantasma);
      socket.off("jugador-salio", this.recibirSalidaJugador);
      socket.off("partida-terminada", this.recibirResultadoPartida);
      socket.off("vidas-actualizadas", this.recibirVidas);
      socket.off("jugador-recibio-dano", this.recibirDano);
      socket.off("llaves-actualizadas", this.recibirLlaves);
      socket.off(
        "recogida-llave-rechazada",
        this.recibirRecogidaRechazada,
      );
      socket.off("salida-rechazada", this.recibirSalidaRechazada);

      this.scale.off("resize", this.ajustarVista, this);
      this.scale.off("resize", this.ajustarElementosPantalla, this);
    });
  }

  ajustarVista() {
    if (!this.mansion) return;

    const ancho = this.scale.width;
    const alto = this.scale.height;

    this.escalaCamara = Math.min(
      1,
      ancho / this.anchoMapa,
      alto / this.altoMapa,
    );

    const camara = this.camaraJuego || this.cameras.main;

    camara.setViewport(0, 0, ancho, alto);
    camara.stopFollow();
    camara.setZoom(this.escalaCamara);
    camara.centerOn(this.anchoMapa / 2, this.altoMapa / 2);
  }

  escucharCambiosPantalla() {
    this.scale.on("resize", this.ajustarVista, this);
    this.scale.on("resize", this.ajustarElementosPantalla, this);
  }

  ajustarElementosPantalla() {
    if (!this.textoLlaves || !this.botonVolver) return;

    const ancho = this.scale.width;
    const alto = this.scale.height;

    if (this.camaraInterfaz) {
      this.camaraInterfaz.setViewport(0, 0, ancho, alto);
      this.camaraInterfaz.setZoom(1);
      this.camaraInterfaz.setScroll(0, 0);
    }

    this.botonVolver.setPosition(20, 20);
    this.textoLlaves.setPosition(ancho - 20, 20);

    if (this.confirmacionAbierta) {
      this.ajustarConfirmacionSalida();
    }
  }

  mostrarConfirmacionSalida() {
    if (this.confirmacionAbierta) return;

    this.confirmacionAbierta = true;

    const ancho = this.scale.width;
    const alto = this.scale.height;

    this.fondoConfirmacion = this.add.rectangle(
      ancho / 2,
      alto / 2,
      ancho,
      alto,
      0x000000,
      0.78,
    );

    this.fondoConfirmacion.setDepth(100);

    this.panelConfirmacion = this.add.rectangle(
      ancho / 2,
      alto / 2,
      Math.min(560, ancho - 40),
      210,
      0x302442,
      1,
    );

    this.panelConfirmacion.setStrokeStyle(3, 0xc49b62);
    this.panelConfirmacion.setDepth(101);

    this.textoConfirmacion = this.add.text(
      ancho / 2,
      alto / 2 - 48,
      "¿ESTÁS SEGURO DE QUE QUIERES\nABANDONAR LA PARTIDA?",
      {
        fontSize: "22px",
        color: "#ffe6a0",
        fontStyle: "bold",
        align: "center",
        wordWrap: { width: Math.min(500, ancho - 80) },
      },
    );

    this.textoConfirmacion.setOrigin(0.5);
    this.textoConfirmacion.setDepth(102);

    this.botonSalir = this.add.text(
      ancho / 2 - 105,
      alto / 2 + 55,
      "SÍ, SALIR",
      {
        fontSize: "17px",
        color: "#ffffff",
        backgroundColor: "#963f49",
        padding: { x: 18, y: 12 },
        fontStyle: "bold",
      },
    );

    this.botonSalir.setOrigin(0.5);
    this.botonSalir.setDepth(102);
    this.botonSalir.setInteractive({ useHandCursor: true });

    this.botonContinuar = this.add.text(
      ancho / 2 + 105,
      alto / 2 + 55,
      "NO, CONTINUAR",
      {
        fontSize: "17px",
        color: "#ffffff",
        backgroundColor: "#594477",
        padding: { x: 18, y: 12 },
        fontStyle: "bold",
      },
    );

    this.botonContinuar.setOrigin(0.5);
    this.botonContinuar.setDepth(102);
    this.botonContinuar.setInteractive({ useHandCursor: true });

    const elementos = [
      this.fondoConfirmacion,
      this.panelConfirmacion,
      this.textoConfirmacion,
      this.botonSalir,
      this.botonContinuar,
    ];

    this.camaraJuego.ignore(elementos);

    this.botonSalir.on("pointerdown", () => {
      socket.emit("salir-partida");
      this.scene.start("MenuScene");
    });

    this.botonContinuar.on("pointerdown", () => {
      elementos.forEach((elemento) => elemento.destroy());
      this.confirmacionAbierta = false;
    });
  }

  ajustarConfirmacionSalida() {
    if (!this.fondoConfirmacion) return;

    const ancho = this.scale.width;
    const alto = this.scale.height;

    this.fondoConfirmacion
      .setPosition(ancho / 2, alto / 2)
      .setSize(ancho, alto);

    this.panelConfirmacion.setPosition(ancho / 2, alto / 2);
    this.textoConfirmacion.setPosition(ancho / 2, alto / 2 - 48);
    this.botonSalir.setPosition(ancho / 2 - 105, alto / 2 + 55);
    this.botonContinuar.setPosition(ancho / 2 + 105, alto / 2 + 55);
  }

  // ======================================
  // SOLICITAR RECOGIDA DE LLAVES
  // ======================================

  comprobarRecogidaLlaves(time) {
    this.llaves.forEach((llave) => {
      if (
        llave.recogida ||
        llave.solicitada ||
        time < llave.solicitudReintento
      ) {
        return;
      }

      const distancia = Phaser.Math.Distance.Between(
        this.jugador.sprite.x,
        this.jugador.sprite.y,
        llave.x,
        llave.y,
      );

      if (distancia < mundo.keyPickupRadius) {
        // Esperamos la confirmación del servidor
        llave.solicitada = true;

        socket.emit("recoger-llave", {
          indice: llave.indice,
        });

        console.log("Solicitud para recoger llave:", llave.indice);
      }
    });
  }

  comprobarContactoFantasma(time) {
    if (!this.jugador || !this.fantasma || this.jugador.eliminado) return;

    if (time < this.invulnerableHasta) return;

    const distancia = Phaser.Math.Distance.Between(
      this.jugador.sprite.x,
      this.jugador.sprite.y,
      this.fantasma.sprite.x,
      this.fantasma.sprite.y,
    );

    if (distancia < 25) {
      this.invulnerableHasta = time + 3000;

      socket.emit("ataque-fantasma");

      console.log("¡El fantasma te ha atrapado!");
    }
  }

  comprobarVictoria(time) {
    if (
      this.llavesRecogidas < 3 ||
      this.partidaTerminada ||
      this.jugador.eliminado ||
      time < this.reintentoEscaparHasta
    ) {
      return;
    }

    const distancia = Phaser.Math.Distance.Between(
      this.jugador.sprite.x,
      this.jugador.sprite.y,
      this.zonaSalida.x,
      this.zonaSalida.y,
    );

    if (distancia < mundo.exit.radius) {
      this.partidaTerminada = true;

      socket.emit("jugador-escapo");

      console.log("Esperando confirmación del servidor...");
    }
  }

  mostrarResultadoPartida(titulo, mensaje) {
    this.jugadoresVisuales.forEach((personaje) => {
      if (personaje.sprite?.anims) {
        personaje.sprite.anims.stop();
      }
    });

    if (this.fantasma?.sprite?.anims) {
      this.fantasma.sprite.anims.stop();
    }

    this.fondoResultado = this.add.rectangle(
      this.scale.width / 2,
      this.scale.height / 2,
      this.scale.width,
      this.scale.height,
      0x000000,
      0.85,
    );

    this.fondoResultado.setDepth(150);

    this.tituloResultado = this.add.text(
      this.scale.width / 2,
      this.scale.height / 2 - 60,
      titulo,
      {
        fontSize: "44px",
        color: "#ffe6a0",
        fontStyle: "bold",
      },
    );

    this.tituloResultado.setOrigin(0.5);
    this.tituloResultado.setDepth(151);

    this.mensajeResultado = this.add.text(
      this.scale.width / 2,
      this.scale.height / 2 + 5,
      mensaje,
      {
        fontSize: "20px",
        color: "#ffffff",
        align: "center",
      },
    );

    this.mensajeResultado.setOrigin(0.5);
    this.mensajeResultado.setDepth(151);

    this.botonResultado = this.add.text(
      this.scale.width / 2,
      this.scale.height / 2 + 90,
      "VOLVER AL MENÚ",
      {
        fontSize: "19px",
        color: "#211b35",
        backgroundColor: "#ffe6a0",
        padding: { x: 20, y: 12 },
        fontStyle: "bold",
      },
    );

    this.botonResultado.setOrigin(0.5);
    this.botonResultado.setDepth(151);
    this.botonResultado.setInteractive({ useHandCursor: true });

    this.botonResultado.on("pointerdown", () => {
      socket.emit("salir-partida");
      this.scene.start("MenuScene");
    });

    this.camaraJuego.ignore([
      this.fondoResultado,
      this.tituloResultado,
      this.mensajeResultado,
      this.botonResultado,
    ]);
  }

  update(time, delta) {
    if (this.partidaTerminada) return;

    if (this.jugador && !this.jugador.eliminado) {
      this.jugador.update(delta, this.limites, this.colisiones);

      if (
        !this.ultimoEnvioMovimiento ||
        time - this.ultimoEnvioMovimiento >= 50
      ) {
        socket.emit("movimiento-jugador", {
          codigo: this.codigoPartida,
          x: this.jugador.sprite.x,
          y: this.jugador.sprite.y,
          direccion: this.jugador.direccion,
          moviendose: this.jugador.sprite.anims.isPlaying,
        });

        this.ultimoEnvioMovimiento = time;
      }

      this.comprobarRecogidaLlaves(time);
    }

    this.jugadoresVisuales.forEach((personaje) => {
      if (!personaje.controlable && !personaje.eliminado) {
        personaje.update(delta, this.limites, this.colisiones);
      }
    });

    this.comprobarContactoFantasma(time);
    this.comprobarVictoria(time);
  }

  mostrarModoEspectador() {
    if (this.modoEspectador) return;

    this.modoEspectador = true;
    this.jugador.eliminar();

    const ancho = this.scale.width;
    const alto = this.scale.height;

    this.fondoEspectador = this.add.rectangle(
      ancho / 2,
      alto / 2,
      ancho,
      alto,
      0x000000,
      0.75,
    );

    this.fondoEspectador.setDepth(120);

    this.panelEspectador = this.add.rectangle(
      ancho / 2,
      alto / 2,
      Math.min(500, ancho - 40),
      220,
      0x302442,
    );

    this.panelEspectador.setStrokeStyle(3, 0xc49b62);
    this.panelEspectador.setDepth(121);

    this.textoEspectador = this.add.text(
      ancho / 2,
      alto / 2 - 45,
      "¡HAS SIDO ELIMINADO!",
      {
        fontSize: "30px",
        color: "#ffe6a0",
        fontStyle: "bold",
        align: "center",
      },
    );

    this.textoEspectador.setOrigin(0.5);
    this.textoEspectador.setDepth(122);

    this.subtextoEspectador = this.add.text(
      ancho / 2,
      alto / 2 + 5,
      "Ahora puedes observar cómo juegan tus amigos.",
      {
        fontSize: "16px",
        color: "#ffffff",
        align: "center",
      },
    );

    this.subtextoEspectador.setOrigin(0.5);
    this.subtextoEspectador.setDepth(122);

    this.botonEspectador = this.add.text(
      ancho / 2,
      alto / 2 + 70,
      "SALIR DE LA PARTIDA",
      {
        fontSize: "17px",
        color: "#ffffff",
        backgroundColor: "#963f49",
        padding: { x: 20, y: 12 },
        fontStyle: "bold",
      },
    );

    this.botonEspectador.setOrigin(0.5);
    this.botonEspectador.setDepth(122);
    this.botonEspectador.setInteractive({ useHandCursor: true });

    this.botonEspectador.on("pointerdown", () => {
      socket.emit("salir-partida");
      this.scene.start("MenuScene");
    });

    this.camaraJuego.ignore([
      this.fondoEspectador,
      this.panelEspectador,
      this.textoEspectador,
      this.subtextoEspectador,
      this.botonEspectador,
    ]);
  }

  mostrarNotificacion(mensaje) {
    const ancho = this.scale.width;

    const notificacion = this.add.text(ancho / 2, 90, `👻 ${mensaje}`, {
      fontSize: "18px",
      color: "#ffe6a0",
      backgroundColor: "#40334e",
      padding: { x: 20, y: 12 },
      align: "center",
    });

    notificacion.setOrigin(0.5);
    notificacion.setDepth(110);

    this.camaraJuego.ignore(notificacion);

    this.time.delayedCall(4000, () => {
      notificacion.destroy();
    });
  }
}
