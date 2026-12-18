import Phaser from "phaser";
import Player from "../entities/Player.js";
import Ghost from "../entities/Ghost.js";
import { obtenerAudioAmbiente } from "../audio/AudioAmbiente.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";
import { navegarEscena } from "../utils/BrowserNavigation.js";
import { socket } from "../../multiplayer/socket.js";
import mundo from "../../../../shared/gameWorld.json";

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
    this.progresoPartida = { misiones: [], jugadores: [] };
    this.eventoVisual = null;
    this.marcadorPista = null;
    this.temporizadorEvento = null;
    this.alertaFantasmaActiva = false;
    this.persecucionSonoraActiva = false;
    this.ultimoAvisoFantasma = 0;
    this.tweenAlertaFantasma = null;
    this.audioAmbiente = null;
    this.recompensasAudioReproducidas = new Set();
    this.proximoPasoSonoro = 0;
    this.ultimaCuentaAtras = -1;
    this.avisoTiempoUnMinuto = false;
    this.avisoTiempoTreintaSegundos = false;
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
    this.alertaFantasmaActiva = false;
    this.persecucionSonoraActiva = false;
    this.ultimoAvisoFantasma = 0;
    this.tweenAlertaFantasma = null;
    this.audioAmbiente = null;
    this.recompensasAudioReproducidas = new Set();
    this.proximoPasoSonoro = 0;
    this.ultimaCuentaAtras = -1;
    this.avisoTiempoUnMinuto = false;
    this.avisoTiempoTreintaSegundos = false;
    this.desfaseRelojServidor = Number.isFinite(datos.fechaServidor)
      ? datos.fechaServidor - Date.now()
      : 0;
    this.duracionPartidaMs = Number.isFinite(datos.duracionPartidaMs)
      ? datos.duracionPartidaMs
      : 120000;
    this.fechaFinPartida = Number.isFinite(datos.terminaEn)
      ? datos.terminaEn
      : Date.now() + this.duracionPartidaMs;

    // Recibimos el estado compartido de las llaves
    this.llavesEstado = datos.llaves || [false, false, false];
    this.progresoPartida = datos.progreso || {
      misiones: [],
      jugadores: [],
    };

    // Recibimos las posiciones aleatorias generadas por el servidor
    this.posicionesLlaves = datos.posicionesLlaves || [];
    this.objetos = (datos.objetos || []).map((objeto) => ({
      ...objeto,
      solicitada: false,
      solicitudReintento: 0,
    }));
    this.estadoFantasma = datos.fantasma || null;

    console.log("Código de partida:", this.codigoPartida);
    console.log("Jugadores:", this.jugadoresPartida);
    console.log("Posiciones de las llaves:", this.posicionesLlaves);
  }

  preload() {
    this.load.image("mansion", "/assets/images/maps/mansion-reference.png");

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
    conectarSonidosInterfaz(this);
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

    this.objetosVisuales = new Map();
    this.objetos.forEach((objeto) => {
      if (objeto.recogido) return;

      const color = objeto.tipo === "pocion" ? 0xe58ba8 : 0xb9c5d8;
      const icono = this.add.container(objeto.x, objeto.y);
      icono.add([
        this.add.circle(0, 0, 23, 0x302442, 0.95).setStrokeStyle(3, color),
        this.add.circle(0, 0, 17, color, 0.28),
      ]);

      const grafico = this.add.graphics();
      grafico.fillStyle(color, 1);
      grafico.lineStyle(2, 0xffffff, 0.95);
      if (objeto.tipo === "pocion") {
        grafico.fillRoundedRect(-8, -5, 16, 20, 4);
        grafico.fillRect(-5, -12, 10, 7);
        grafico.lineBetween(-6, 1, 6, 1);
      } else {
        grafico.fillCircle(-5, 2, 7);
        grafico.fillCircle(4, -2, 9);
        grafico.fillCircle(8, 6, 6);
      }
      icono.add(grafico);
      icono.setDepth(7);
      this.tweens.add({
        targets: icono,
        y: objeto.y - 5,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      this.objetosVisuales.set(objeto.id, icono);
    });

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

    this.textoTemporizador = this.add.text(0, 25, "⏱ 02:00", {
      fontSize: "20px",
      color: "#ffe6a0",
      fontStyle: "bold",
      backgroundColor: "#40334e",
      padding: { x: 10, y: 7 },
    });
    this.textoTemporizador.setOrigin(0.5, 0);
    this.textoTemporizador.setDepth(30);

    this.audioAmbiente = obtenerAudioAmbiente(this.sound?.context);
    this.audioAmbiente.detenerMusica();
    this.audioAmbiente.cambiarAmbiente("exploracion");

    this.textoProgreso = this.add.text(20, 82, "", {
      fontSize: "14px",
      color: "#fff1c4",
      backgroundColor: "#302442",
      padding: { x: 10, y: 8 },
      lineSpacing: 4,
      wordWrap: { width: 245 },
    });
    this.textoProgreso.setDepth(30);
    this.barraExperienciaFondo = this.add
      .rectangle(20, 0, 185, 8, 0x211b35, 1)
      .setOrigin(0, 0)
      .setDepth(31);
    this.barraExperiencia = this.add
      .rectangle(20, 0, 0, 8, 0xffd76a, 1)
      .setOrigin(0, 0)
      .setDepth(32);
    this.actualizarHUDProgreso(this.progresoPartida);

    this.textoAlertaFantasma = this.add.text(
      this.scale.width / 2,
      78,
      "¡EL FANTASMA ESTÁ CERCA!",
      {
        fontSize: "18px",
        color: "#ffc5d0",
        backgroundColor: "#302442",
        padding: { x: 12, y: 8 },
        fontStyle: "bold",
      },
    );
    this.textoAlertaFantasma.setOrigin(0.5);
    this.textoAlertaFantasma.setDepth(33);
    this.textoAlertaFantasma.setVisible(false);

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
      this.actualizarHUDProgreso(datos.progreso);
      this.mostrarRecompensas(datos.recompensas);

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
          this.mostrarEfectoRecompensa(llave.x, llave.y);
          if (datos.jugador?.id === socket.id && this.llavesRecogidas < 3) {
            this.audioAmbiente?.reproducirEfecto("llave", {
              id: `${this.codigoPartida}:llave:${indice}`,
            });
          }

          if (llave.pista) {
            llave.pista.destroy();
            llave.pista = null;
          }

          if (this.marcadorPista?.indiceLlave === indice) {
            this.marcadorPista.destroy();
            this.marcadorPista = null;
          }
        }
      });

      console.log("Llaves compartidas:", this.llavesRecogidas, "/3");

      if (this.llavesRecogidas === 3) {
        this.audioAmbiente?.reproducirEfecto("llaves-completas", {
          id: `${this.codigoPartida}:llaves-completas`,
        });
        this.audioAmbiente?.cambiarAmbiente("suspense");
        this.mostrarNotificacion("¡Todas las llaves están recogidas!");
      }
    };

    socket.on("llaves-actualizadas", this.recibirLlaves);

    this.recibirProgresoPartida = (datos) => {
      this.actualizarHUDProgreso(datos.progreso);
      this.mostrarRecompensas(datos.recompensas);
    };
    socket.on("progreso-partida", this.recibirProgresoPartida);

    this.recibirEventoMansion = (datos) => {
      this.mostrarEventoMansion(datos);
    };
    socket.on("evento-mansion", this.recibirEventoMansion);

    this.recibirObjetos = (datos) => {
      const objetoRecogido = datos.objetos?.find((objeto) => {
        const objetoAnterior = this.objetos.find(
          (actual) => actual.id === objeto.id,
        );
        return objeto.recogido && !objetoAnterior?.recogido;
      });
      if (objetoRecogido) {
        this.mostrarEfectoRecompensa(objetoRecogido.x, objetoRecogido.y);
        if (datos.jugador?.id === socket.id) {
          this.audioAmbiente?.reproducirEfecto(
            datos.tipo === "pocion" ? "pocion" : "objeto",
            { id: `${this.codigoPartida}:objeto:${objetoRecogido.id}` },
          );
        }
      }

      this.objetos = (datos.objetos || []).map((objeto) => ({
        ...objeto,
        solicitada: false,
        solicitudReintento: 0,
      }));

      this.objetos.forEach((objeto) => {
        if (!objeto.recogido) return;
        this.objetosVisuales.get(objeto.id)?.destroy();
        this.objetosVisuales.delete(objeto.id);
      });

      this.actualizarHUDProgreso(datos.progreso);
      this.mostrarRecompensas(datos.recompensas);
      this.mostrarNotificacion(
        datos.jugador.id === socket.id
          ? `Has encontrado ${datos.tipo === "bomba-humo" ? "una bomba de humo" : "una poción"}.`
          : `${datos.jugador.nombre} ha encontrado un objeto.`,
      );
    };
    socket.on("objetos-actualizados", this.recibirObjetos);

    this.recibirObjetoUsado = (datos) => {
      this.mostrarNotificacion(datos.mensaje);
      if (datos.jugador?.id === socket.id) {
        this.audioAmbiente?.reproducirEfecto("humo", {
          id: `${this.codigoPartida}:objeto-usado:${datos.jugador.id}`,
        });
      }
      const jugadorActualizado = datos.jugador;
      const jugadores = (this.progresoPartida.jugadores || []).map((jugador) =>
        jugador.id === jugadorActualizado.id
          ? { ...jugador, ...jugadorActualizado }
          : jugador,
      );
      this.actualizarHUDProgreso({
        ...this.progresoPartida,
        jugadores,
      });

      if (datos.fantasma) {
        const humo = this.add.container(datos.fantasma.x, datos.fantasma.y);
        humo.add([
          this.add.circle(-12, 0, 20, 0xc3c6d6, 0.58),
          this.add.circle(10, -5, 24, 0xd8d9e3, 0.52),
          this.add.circle(19, 9, 17, 0xaeb4c9, 0.55),
        ]);
        humo.setDepth(20);
        this.camaraInterfaz.ignore(humo);
        this.tweens.add({
          targets: humo,
          scale: 1.5,
          alpha: 0.2,
          duration: datos.duracionMs,
        });
        this.time.delayedCall(datos.duracionMs, () => humo.destroy());
      }
    };
    socket.on("objeto-usado", this.recibirObjetoUsado);

    this.recibirObjetoRechazado = (datos) => {
      const objeto = this.objetos.find((actual) => actual.id === datos.id);
      if (objeto && !objeto.recogido) {
        objeto.solicitada = false;
        objeto.solicitudReintento = this.time.now + 500;
      }
    };
    socket.on("recogida-objeto-rechazada", this.recibirObjetoRechazado);
    this.eventoUsoObjetoRechazado = () => {
      this.mostrarNotificacion("No tienes una bomba de humo disponible.");
    };
    socket.on("uso-objeto-rechazado", this.eventoUsoObjetoRechazado);

    this.eventoUsarObjeto = () => {
      if (
        this.jugador?.eliminado ||
        this.partidaTerminada ||
        this.confirmacionAbierta ||
        !this.bombaHumoLocal
      ) {
        return;
      }
      socket.emit("usar-objeto");
    };
    this.input.keyboard.on("keydown-SPACE", this.eventoUsarObjeto);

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

      if (datos.id === socket.id) {
        this.audioAmbiente?.reproducirEfecto(
          datos.eliminado ? "eliminacion" : "ataque",
          { id: `${this.codigoPartida}:daño:${datos.id}:${datos.vidas}` },
        );
        if (datos.eliminado) this.audioAmbiente?.cambiarAmbiente("suspense");
      }

      if (datos.id === socket.id && datos.eliminado) {
        this.mostrarModoEspectador();
      }
    };

    socket.on("jugador-recibio-dano", this.recibirDano);

    // NOTIFICAR SALIDA DE JUGADORES
    this.recibirSalidaJugador = (datos) => {
      this.mostrarNotificacion(datos.mensaje);

      if (datos.jugadores) {
        this.audioAmbiente?.reproducirEfecto("jugador-sale", {
          id: `${this.codigoPartida}:sale:${datos.jugadores.length}:${datos.nombre}`,
        });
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
      this.audioAmbiente?.detenerMusica();
      this.audioAmbiente?.reproducirEfecto(soyGanador ? "victoria" : "derrota", {
        id: `${this.codigoPartida}:resultado:${datos.ganador?.id || datos.motivo}`,
      });

      if (soyGanador) {
        this.mostrarResultadoPartida(
          "¡VICTORIA!",
          "¡Has conseguido escapar de la mansión!",
          datos.resumen,
        );
      } else {
        this.mostrarResultadoPartida(
          "¡DERROTA!",
          datos.ganador
            ? `El ganador ha sido ${datos.ganador.nombre}.`
            : datos.motivo === "tiempo-agotado"
              ? "Se agotaron los 2 minutos para escapar."
              : "Todos los jugadores han perdido sus vidas.",
          datos.resumen,
        );
      }
    };

    socket.on("partida-terminada", this.recibirResultadoPartida);

    // SEPARAR MUNDO E INTERFAZ
    this.elementosInterfaz = [
      this.textoLlaves,
      this.textoTemporizador,
      this.textoProgreso,
      this.textoAlertaFantasma,
      this.barraExperienciaFondo,
      this.barraExperiencia,
      this.botonVolver,
    ];

    this.elementosMundo = this.children.list.filter(
      (elemento) => !this.elementosInterfaz.includes(elemento),
    );

    this.camaraJuego.ignore(this.elementosInterfaz);
    this.camaraInterfaz.ignore(this.elementosMundo);

    this.ajustarElementosPantalla();

    // LIMPIAR EVENTOS
    this.events.once("shutdown", () => {
      this.temporizadorEvento?.remove(false);
      this.tweenAlertaFantasma?.stop();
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
      socket.off("progreso-partida", this.recibirProgresoPartida);
      socket.off("evento-mansion", this.recibirEventoMansion);
      socket.off("objetos-actualizados", this.recibirObjetos);
      socket.off("objeto-usado", this.recibirObjetoUsado);
      socket.off("recogida-objeto-rechazada", this.recibirObjetoRechazado);
      socket.off("uso-objeto-rechazado", this.eventoUsoObjetoRechazado);
      this.input.keyboard.off("keydown-SPACE", this.eventoUsarObjeto);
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
    if (ancho < 600) {
      this.textoLlaves.setFontSize(18);
      this.textoTemporizador.setFontSize(15);
    } else {
      this.textoLlaves.setFontSize(22);
      this.textoTemporizador.setFontSize(20);
    }
    this.textoProgreso.setPosition(20, 78);
    this.textoAlertaFantasma.setPosition(ancho / 2, 78);
    this.textoLlaves.setPosition(ancho - 20, 20);
    this.textoTemporizador.setPosition(ancho / 2, 20);
    const barraY = this.textoProgreso.y + this.textoProgreso.height + 4;
    this.barraExperienciaFondo.setPosition(20, barraY);
    this.barraExperiencia.setPosition(20, barraY);

    if (this.eventoVisual) {
      this.eventoVisual.setPosition(ancho / 2, alto / 2);
      this.eventoVisual.setSize(ancho, alto);
    }

    if (this.fondoResultado) {
      this.fondoResultado.setPosition(ancho / 2, alto / 2).setSize(ancho, alto);
      this.tituloResultado.setPosition(ancho / 2, alto / 2 - 110);
      this.mensajeResultado.setPosition(ancho / 2, alto / 2 - 55);
      this.textoResumenResultado.setPosition(ancho / 2, alto / 2 + 25);
      const yBotones = alto / 2 + Math.min(115, alto * 0.26);
      if (ancho < 700) {
        this.botonNuevaPartida.setPosition(ancho / 2, yBotones);
        this.botonResultado.setPosition(ancho / 2, yBotones + 47);
      } else {
        this.botonNuevaPartida.setPosition(ancho / 2 - 145, yBotones);
        this.botonResultado.setPosition(ancho / 2 + 145, yBotones);
      }
    }

    if (this.confirmacionAbierta) {
      this.ajustarConfirmacionSalida();
    }
  }

  actualizarHUDProgreso(progreso) {
    if (!progreso) return;

    this.progresoPartida = progreso;
    if (!this.textoProgreso) return;

    const jugador = progreso.jugadores?.find(
      (datosJugador) => datosJugador.id === socket.id,
    );
    this.bombaHumoLocal = jugador?.bombaHumo || 0;
    const progresoXP = jugador
      ? jugador.xpEnNivel / jugador.xpParaSiguienteNivel
      : 0;
    this.barraExperiencia?.setSize(185 * progresoXP, 8);
    const misiones = (progreso.misiones || []).map((mision) => {
      const marca = mision.completada ? "✓" : "•";
      return `${marca} ${mision.nombre}: ${mision.progreso}/${mision.objetivo}`;
    });
    const lineasJugador = jugador
      ? [
          `NIVEL ${jugador.nivel} · ${jugador.puntos} puntos`,
          `XP ${jugador.xpEnNivel}/${jugador.xpParaSiguienteNivel}`,
          `Objeto: ${this.bombaHumoLocal ? "Bomba de humo (ESPACIO)" : "—"}`,
        ]
      : [];

    this.textoProgreso.setText([...lineasJugador, ...misiones].join("\n"));
    const barraY = this.textoProgreso.y + this.textoProgreso.height + 4;
    this.barraExperienciaFondo?.setPosition(20, barraY);
    this.barraExperiencia?.setPosition(20, barraY);
  }

  mostrarRecompensas(recompensas = []) {
    let idRecompensaSonora = null;
    recompensas
      .filter((recompensa) => recompensa.jugadorId === socket.id)
      .forEach((recompensa) => {
        const subida = recompensa.subioNivel
          ? ` ¡Has subido al nivel ${recompensa.nivel}!`
          : "";
        this.mostrarNotificacion(
          `${recompensa.motivo}: +${recompensa.puntos} puntos · +${recompensa.xp} XP${subida}`,
        );
        if (recompensa.motivo !== "Llave encontrada") {
          const clave = `${this.codigoPartida}:${recompensa.jugadorId}:${recompensa.motivo}`;
          if (!this.recompensasAudioReproducidas.has(clave)) {
            this.recompensasAudioReproducidas.add(clave);
            idRecompensaSonora ||= clave;
          }
        }
      });
    if (idRecompensaSonora) {
      this.audioAmbiente?.reproducirEfecto("recompensa", {
        id: idRecompensaSonora,
      });
    }
  }

  mostrarEfectoRecompensa(x, y) {
    const anillo = this.add.circle(x, y, 10, 0xffd76a, 0.4);
    anillo.setStrokeStyle(3, 0xffe6a0, 1);
    anillo.setDepth(18);
    this.camaraInterfaz.ignore(anillo);
    this.tweens.add({
      targets: anillo,
      scale: 3,
      alpha: 0,
      duration: 500,
      onComplete: () => anillo.destroy(),
    });

  }

  actualizarAlertaFantasma(time) {
    if (!this.jugador || !this.fantasma) return;
    if (this.jugador.eliminado) {
      this.alertaFantasmaActiva = false;
      this.persecucionSonoraActiva = false;
      this.tweenAlertaFantasma?.stop();
      this.tweenAlertaFantasma = null;
      this.textoAlertaFantasma.setAlpha(1).setVisible(false);
      this.audioAmbiente?.cambiarAmbiente(
        this.llavesRecogidas === 3 ? "suspense" : "exploracion",
      );
      return;
    }

    const distancia = Phaser.Math.Distance.Between(
      this.jugador.sprite.x,
      this.jugador.sprite.y,
      this.fantasma.sprite.x,
      this.fantasma.sprite.y,
    );

    if (distancia <= mundo.ghostDetectionRadius) {
      const enPersecucion = distancia <= mundo.ghostDetectionRadius * 0.55;
      this.audioAmbiente?.cambiarAmbiente(
        enPersecucion ? "persecucion" : "suspense",
      );
      if (enPersecucion && !this.persecucionSonoraActiva) {
        this.audioAmbiente?.reproducirEfecto("fantasma-risa", {
          cooldownMs: 15000,
        });
      } else if (!enPersecucion && !this.alertaFantasmaActiva) {
        this.audioAmbiente?.reproducirEfecto("fantasma-movimiento", {
          cooldownMs: 12000,
        });
      }
      this.persecucionSonoraActiva = enPersecucion;
      if (!this.alertaFantasmaActiva) {
        this.alertaFantasmaActiva = true;
        this.textoAlertaFantasma.setVisible(true);
        this.tweenAlertaFantasma = this.tweens.add({
          targets: this.textoAlertaFantasma,
          alpha: 0.55,
          duration: 450,
          yoyo: true,
          repeat: -1,
        });
        this.audioAmbiente?.reproducirEfecto("fantasma-aparece", {
          cooldownMs: 8000,
        });
      }

      if (enPersecucion) {
        this.audioAmbiente?.reproducirEfecto("latido", { cooldownMs: 2400 });
      }

      if (!this.ultimoAvisoFantasma || time - this.ultimoAvisoFantasma >= 6000) {
        this.ultimoAvisoFantasma = time;
        this.mostrarNotificacion("¡El fantasma está cerca!");
        this.audioAmbiente?.reproducirAvisoFantasma();
      }
      return;
    }

    if (
      this.alertaFantasmaActiva &&
      distancia > mundo.ghostDetectionRadius + 35
    ) {
      this.alertaFantasmaActiva = false;
      this.tweenAlertaFantasma?.stop();
      this.tweenAlertaFantasma = null;
      this.textoAlertaFantasma.setAlpha(1).setVisible(false);
    }
    if (distancia > mundo.ghostDetectionRadius) {
      this.persecucionSonoraActiva = false;
      this.audioAmbiente?.cambiarAmbiente(
        this.llavesRecogidas === 3 ? "suspense" : "exploracion",
      );
    }
  }

  mostrarEventoMansion(evento) {
    if (!evento?.id || !Number.isFinite(evento.duracionMs)) return;

    if (this.temporizadorEvento) {
      this.temporizadorEvento.remove(false);
      this.temporizadorEvento = null;
    }
    this.eventoVisual?.destroy();
    this.eventoVisual = null;
    this.marcadorPista?.destroy();
    this.marcadorPista = null;

    this.mostrarNotificacion(evento.mensaje);
    const efectosEvento = {
      "apagón": "apagón",
      niebla: "niebla",
      "pista-llave": "pista-llave",
    };
    const efecto = efectosEvento[evento.tipo];
    if (efecto) {
      this.audioAmbiente?.reproducirEfecto(efecto, {
        id: `${this.codigoPartida}:evento:${evento.id}`,
      });
    }

    if (evento.tipo === "apagón" || evento.tipo === "niebla") {
      const oscuro = evento.tipo === "apagón";
      this.eventoVisual = this.add.rectangle(
        this.scale.width / 2,
        this.scale.height / 2,
        this.scale.width,
        this.scale.height,
        oscuro ? 0x080615 : 0x77718f,
        oscuro ? 0.68 : 0.3,
      );
      this.eventoVisual.setDepth(15);
      this.camaraJuego.ignore(this.eventoVisual);
    } else if (evento.tipo === "pista-llave" && evento.llave) {
      const llave = this.llaves.find(
        (actual) => actual.indice === evento.llave.indice && !actual.recogida,
      );
      if (llave) {
        this.marcadorPista = this.add.circle(
          evento.llave.x,
          evento.llave.y,
          43,
          0xffd76a,
          0.16,
        );
        this.marcadorPista.setStrokeStyle(4, 0xffe6a0, 0.95);
        this.marcadorPista.setDepth(9);
        this.marcadorPista.indiceLlave = evento.llave.indice;
        this.camaraInterfaz.ignore(this.marcadorPista);
        this.tweens.add({
          targets: this.marcadorPista,
          scale: 1.35,
          alpha: 0.35,
          duration: 650,
          yoyo: true,
          repeat: -1,
        });
      }
    }

    this.temporizadorEvento = this.time.delayedCall(evento.duracionMs, () => {
      this.eventoVisual?.destroy();
      this.eventoVisual = null;
      this.marcadorPista?.destroy();
      this.marcadorPista = null;
      this.temporizadorEvento = null;
    });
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
      navegarEscena(this, "MenuScene");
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

  comprobarRecogidaObjetos(time) {
    this.objetos.forEach((objeto) => {
      if (
        objeto.recogido ||
        objeto.solicitada ||
        time < objeto.solicitudReintento
      ) {
        return;
      }

      const distancia = Phaser.Math.Distance.Between(
        this.jugador.sprite.x,
        this.jugador.sprite.y,
        objeto.x,
        objeto.y,
      );

      if (distancia < mundo.keyPickupRadius) {
        objeto.solicitada = true;
        socket.emit("recoger-objeto", { id: objeto.id });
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

  mostrarResultadoPartida(titulo, mensaje, resumen) {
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

    const ancho = this.scale.width;
    const alto = this.scale.height;
    const jugador = resumen?.jugadores?.find(
      (datosJugador) => datosJugador.id === socket.id,
    );
    const misiones = resumen?.misiones || [];
    const misionesCompletadas = misiones
      .filter((mision) => mision.completada)
      .map((mision) => mision.nombre);
    const logros = jugador?.logros?.map((logro) => logro.nombre) || [];
    const lineasResumen = [
      `Duración: ${resumen?.duracionSegundos ?? 0} s · Llaves: ${resumen?.llavesRecogidas ?? 0}/3`,
      jugador
        ? `Nivel ${jugador.nivel} · ${jugador.puntos} puntos · ${jugador.xp} XP`
        : "",
      `Misiones completadas: ${misionesCompletadas.join(", ") || "ninguna"}`,
      logros.length ? `Logros: ${logros.join(", ")}` : "Logros: ninguno esta vez",
    ].filter(Boolean);

    this.tituloResultado = this.add.text(
      ancho / 2,
      alto / 2 - 110,
      titulo,
      {
        fontSize: ancho < 600 ? "32px" : "44px",
        color: "#ffe6a0",
        fontStyle: "bold",
      },
    );

    this.tituloResultado.setOrigin(0.5);
    this.tituloResultado.setDepth(151);

    this.mensajeResultado = this.add.text(
      ancho / 2,
      alto / 2 - 55,
      mensaje,
      {
        fontSize: ancho < 600 ? "16px" : "20px",
        color: "#ffffff",
        align: "center",
        wordWrap: { width: Math.max(240, ancho - 60) },
      },
    );

    this.mensajeResultado.setOrigin(0.5);
    this.mensajeResultado.setDepth(151);

    this.textoResumenResultado = this.add.text(
      ancho / 2,
      alto / 2 + 25,
      lineasResumen.join("\n"),
      {
        fontSize: ancho < 600 ? "13px" : "15px",
        color: "#fff1c4",
        align: "center",
        lineSpacing: 7,
        wordWrap: { width: Math.max(260, ancho - 50) },
      },
    );
    this.textoResumenResultado.setOrigin(0.5);
    this.textoResumenResultado.setDepth(151);

    const yBotones = alto / 2 + Math.min(115, alto * 0.26);
    this.botonNuevaPartida = this.add.text(
      ancho < 700 ? ancho / 2 : ancho / 2 - 145,
      yBotones,
      "NUEVA PARTIDA",
      {
        fontSize: "17px",
        color: "#ffffff",
        backgroundColor: "#594477",
        padding: { x: 18, y: 12 },
        fontStyle: "bold",
      },
    );
    this.botonNuevaPartida.setOrigin(0.5);
    this.botonNuevaPartida.setDepth(151);
    this.botonNuevaPartida.setInteractive({ useHandCursor: true });

    this.botonResultado = this.add.text(
      ancho < 700 ? ancho / 2 : ancho / 2 + 145,
      ancho < 700 ? yBotones + 47 : yBotones,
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

    this.botonNuevaPartida.on("pointerdown", () => {
      socket.emit("salir-partida");
      navegarEscena(this, "CrearPartidaScene");
    });

    this.botonResultado.on("pointerdown", () => {
      socket.emit("salir-partida");
      navegarEscena(this, "MenuScene");
    });

    this.camaraJuego.ignore([
      this.fondoResultado,
      this.tituloResultado,
      this.mensajeResultado,
      this.textoResumenResultado,
      this.botonNuevaPartida,
      this.botonResultado,
    ]);
  }

  update(time, delta) {
    this.actualizarTemporizadorPartida();
    if (this.partidaTerminada) return;

    if (this.jugador && !this.jugador.eliminado) {
      const xAnterior = this.jugador.sprite.x;
      const yAnterior = this.jugador.sprite.y;
      this.jugador.update(delta, this.limites, this.colisiones);
      const seDesplazo =
        Phaser.Math.Distance.Between(
          xAnterior,
          yAnterior,
          this.jugador.sprite.x,
          this.jugador.sprite.y,
        ) > 0.1;

      if (
        seDesplazo &&
        this.jugador.sprite.anims.isPlaying &&
        this.audioAmbiente?.activo &&
        time >= this.proximoPasoSonoro
      ) {
        this.audioAmbiente.reproducirPaso();
        this.proximoPasoSonoro = time + 390;
      }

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
      this.comprobarRecogidaObjetos(time);
    }

    this.jugadoresVisuales.forEach((personaje) => {
      if (!personaje.controlable && !personaje.eliminado) {
        personaje.update(delta, this.limites, this.colisiones);
      }
    });

    this.comprobarContactoFantasma(time);
    this.actualizarAlertaFantasma(time);
    this.comprobarVictoria(time);
  }

  actualizarTemporizadorPartida() {
    if (!this.textoTemporizador || !this.fechaFinPartida) return;

    const ahoraServidor = Date.now() + this.desfaseRelojServidor;
    const milisegundosRestantes = Math.max(
      0,
      this.fechaFinPartida - ahoraServidor,
    );
    const segundosRestantes = Math.ceil(milisegundosRestantes / 1000);
    const minutos = Math.floor(segundosRestantes / 60);
    const segundos = segundosRestantes % 60;

    this.textoTemporizador.setText(
      `⏱ ${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`,
    );
    this.textoTemporizador.setColor(
      segundosRestantes <= 30 ? "#ff8b86" : "#ffe6a0",
    );

    if (segundosRestantes === this.ultimaCuentaAtras) return;
    this.ultimaCuentaAtras = segundosRestantes;

    if (segundosRestantes <= 60 && !this.avisoTiempoUnMinuto) {
      this.avisoTiempoUnMinuto = true;
      this.mostrarNotificacion("¡Queda 1 minuto para escapar!");
    }

    if (
      segundosRestantes <= 30 &&
      segundosRestantes > 0 &&
      !this.avisoTiempoTreintaSegundos
    ) {
      this.avisoTiempoTreintaSegundos = true;
      this.mostrarNotificacion("¡Solo quedan 30 segundos!");
    }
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
      navegarEscena(this, "MenuScene");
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
