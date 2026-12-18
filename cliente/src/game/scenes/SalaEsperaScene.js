import Phaser from "phaser";
import { socket } from "../../multiplayer/socket.js";
import { navegarEscena } from "../utils/BrowserNavigation.js";
import centrarEscenaInterfaz from "../utils/centrarEscenaInterfaz.js";
import { obtenerAudioAmbiente } from "../audio/AudioAmbiente.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";

export default class SalaEsperaScene extends Phaser.Scene {
  constructor() {
    super("SalaEsperaScene");

    // Guardamos los datos recibidos del servidor
    this.codigoPartida = "";
    this.jugadores = [];
    this.posicionesLlaves = [];

    // Colores para distinguir a los jugadores
    this.coloresJugadores = [0xb58be8, 0x75c9c0, 0xe9a46c, 0xe58ba8];

    this.elementosJugadores = [];
  }

  // Recibimos los datos enviados desde las otras escenas
  init(datos) {
    this.codigoPartida = datos.codigo || "";
    this.jugadores = datos.jugadores || [];
    this.posicionesLlaves = datos.posicionesLlaves || [];
  }

  create() {
    conectarSonidosInterfaz(this);
    this.audioAmbiente = obtenerAudioAmbiente(this.sound?.context);
    this.audioAmbiente.cambiarAmbiente("exploracion");
    this.audioAmbiente.iniciarMusica();
    centrarEscenaInterfaz(this);

    const centroX = 400;

    // Fondo principal
    this.cameras.main.setBackgroundColor("#211b35");

    // Decoración del fondo
    for (let i = 0; i < 30; i++) {
      const x = Phaser.Math.Between(20, 780);
      const y = Phaser.Math.Between(10, 590);

      this.add.circle(x, y, 2, 0xf5d77a, 0.35);
    }

    // Título principal
    this.add
      .text(centroX, 42, "✦  SALA DE ESPERA  ✦", {
        fontSize: "34px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(centroX, 82, "La mansión espera a sus visitantes...", {
        fontSize: "16px",
        color: "#d8cce8",
      })
      .setOrigin(0.5);

    // Tarjeta principal
    this.add
      .rectangle(centroX, 300, 590, 400, 0x302442)
      .setStrokeStyle(2, 0x98734c);

    // Sección del código
    this.add
      .text(centroX, 130, "CÓDIGO DE INVITACIÓN", {
        fontSize: "17px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Fondo del código
    this.add
      .rectangle(centroX, 178, 300, 55, 0xf3e5c8)
      .setStrokeStyle(2, 0xb58b55);

    // Código recibido del servidor
    this.textoCodigo = this.add
      .text(centroX, 178, this.codigoPartida, {
        fontSize: "27px",
        color: "#594477",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Botón para copiar el código
    this.crearBoton("COPIAR CÓDIGO", centroX, 220, 180, 34, () => {
      this.copiarCodigo();
    });

    // Título de jugadores
    this.add
      .text(centroX, 265, "AVENTUREROS", {
        fontSize: "22px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Texto para mostrar el número de jugadores
    this.textoCantidad = this.add
      .text(centroX, 290, "", {
        fontSize: "14px",
        color: "#d8cce8",
      })
      .setOrigin(0.5);

    // Creamos las cuatro tarjetas de jugadores
    this.crearTarjetasJugadores();

    // Mostramos los jugadores actuales
    this.actualizarJugadores(this.jugadores);

    // Botón para empezar la partida
    this.crearBoton("✦ EMPEZAR PARTIDA ✦", centroX, 515, 260, 48, () => {
      // Comprobamos que haya al menos dos jugadores
      if (this.jugadores.length < 2) {
        alert("Necesitas al menos 2 jugadores para comenzar.");
        return;
      }

      // Comprobamos que no haya más de cuatro jugadores
      if (this.jugadores.length > 4) {
        alert("El máximo permitido es de 4 jugadores.");
        return;
      }

      // Enviamos la petición al servidor
      socket.emit("iniciar-partida", {
        codigo: this.codigoPartida,
      });
    });

    // Botón para salir
    this.crearBoton("SALIR DE LA SALA", centroX, 570, 190, 35, () => {
      socket.emit("salir-partida");
      navegarEscena(this, "MenuScene");
    });

    // Escuchamos las actualizaciones de jugadores del servidor
    this.eventoJugadores = (datos) => {
      if (datos.codigo === this.codigoPartida) {
        const idsAnteriores = new Set(this.jugadores.map((jugador) => jugador.id));
        const idsActuales = new Set(datos.jugadores.map((jugador) => jugador.id));
        datos.jugadores
          .filter((jugador) => !idsAnteriores.has(jugador.id))
          .forEach((jugador) => {
            this.audioAmbiente?.reproducirEfecto("jugador-entra", {
              id: `${this.codigoPartida}:entra:${jugador.id}`,
            });
          });
        this.jugadores
          .filter((jugador) => !idsActuales.has(jugador.id))
          .forEach((jugador) => {
            this.audioAmbiente?.reproducirEfecto("jugador-sale", {
              id: `${this.codigoPartida}:sale:${jugador.id}`,
            });
          });
        this.actualizarJugadores(datos.jugadores);
      }
    };

    socket.on("jugadores-actualizados", this.eventoJugadores);

    // Escuchamos cuando el servidor inicia la partida
    this.eventoPartidaIniciada = (datos) => {
      // Comprobamos que sea nuestra partida
      if (datos.codigo === this.codigoPartida) {
        console.log("¡La partida ha comenzado!");
        this.audioAmbiente?.reproducirEfecto("puerta-abre", {
          id: `${this.codigoPartida}:inicio`,
        });

        // Entramos en la mansión y enviamos todos los datos
        // necesarios para que los jugadores tengan el mismo estado
        navegarEscena(this, "MansionScene", {
          codigo: datos.codigo,
          jugadores: datos.jugadores,
          llaves: datos.llaves,
          fechaServidor: datos.fechaServidor,
          terminaEn: datos.terminaEn,
          duracionPartidaMs: datos.duracionPartidaMs,

          // Posiciones aleatorias de las tres llaves
          posicionesLlaves: datos.posicionesLlaves || [],
          objetos: datos.objetos || [],
          fantasma: datos.fantasma || null,
          progreso: datos.progreso || { misiones: [], jugadores: [] },
        });
      }
    };

    socket.on("partida-iniciada", this.eventoPartidaIniciada);

    this.eventoErrorPartida = (datos) => {
      alert(datos?.mensaje || "No se pudo completar la acción de la sala.");
    };
    socket.on("error-partida", this.eventoErrorPartida);

    // Eliminamos los eventos cuando abandonamos esta escena
    this.events.once("shutdown", () => {
      socket.off("jugadores-actualizados", this.eventoJugadores);
      socket.off("partida-iniciada", this.eventoPartidaIniciada);
      socket.off("error-partida", this.eventoErrorPartida);
    });
  }

  // Creamos las tarjetas de los cuatro jugadores
  crearTarjetasJugadores() {
    const posiciones = [
      { x: 275, y: 355 },
      { x: 525, y: 355 },
      { x: 275, y: 435 },
      { x: 525, y: 435 },
    ];

    posiciones.forEach((posicion, indice) => {
      // Fondo de cada tarjeta
      const fondo = this.add
        .rectangle(posicion.x, posicion.y, 220, 62, 0x443456)
        .setStrokeStyle(1, 0x8062a5);

      // Círculo que identifica al jugador
      const avatar = this.add.circle(
        posicion.x - 83,
        posicion.y,
        15,
        this.coloresJugadores[indice],
      );

      // Número del jugador
      const numero = this.add
        .text(posicion.x - 83, posicion.y, String(indice + 1), {
          fontSize: "14px",
          color: "#211b35",
          fontStyle: "bold",
        })
        .setOrigin(0.5);

      // Nombre del jugador
      const nombre = this.add
        .text(posicion.x - 60, posicion.y - 7, "Esperando...", {
          fontSize: "14px",
          color: "#d8cce8",
          fontStyle: "bold",
        })
        .setOrigin(0, 0.5);

      // Estado y personaje del jugador
      const estado = this.add
        .text(posicion.x - 60, posicion.y + 13, "Plaza disponible", {
          fontSize: "11px",
          color: "#a99abf",
        })
        .setOrigin(0, 0.5);

      // Guardamos todos los elementos de la tarjeta
      this.elementosJugadores.push({
        fondo,
        avatar,
        numero,
        nombre,
        estado,
      });
    });
  }

  // Actualizamos las tarjetas con los jugadores recibidos
  actualizarJugadores(jugadores) {
    this.jugadores = jugadores || [];

    // Actualizamos el contador
    this.textoCantidad.setText(
      `(${this.jugadores.length}/4 jugadores conectados)`,
    );

    this.elementosJugadores.forEach((elementos, indice) => {
      const jugador = this.jugadores[indice];

      if (jugador) {
        // Mostramos el nombre real del jugador
        elementos.nombre.setText(jugador.nombre);

        // Identificamos el personaje elegido
        const personaje =
          jugador.tipo === "chica"
            ? "👧 Chica"
            : jugador.tipo === "chico"
              ? "👦 Chico"
              : "Personaje";

        // Indicamos si es el anfitrión y mostramos su personaje
        const rol = indice === 0 ? "Anfitrión" : "Conectado";

        elementos.estado.setText(`${rol} · ${personaje}`);

        elementos.estado.setColor("#f5d77a");

        // Aplicamos el color del jugador
        elementos.avatar.setFillStyle(
          jugador.color ?? this.coloresJugadores[indice],
        );

        elementos.fondo.setFillStyle(0x594477);
      } else {
        // Mostramos una plaza disponible
        elementos.nombre.setText("Esperando...");
        elementos.estado.setText("Plaza disponible");
        elementos.estado.setColor("#a99abf");

        elementos.avatar.setFillStyle(0x65577a);
        elementos.fondo.setFillStyle(0x443456);
      }
    });
  }

  // Copiamos el código de invitación
  copiarCodigo() {
    if (!this.codigoPartida) return;

    navigator.clipboard
      .writeText(this.codigoPartida)
      .then(() => {
        this.textoCodigo.setText("¡COPIADO!");

        this.time.delayedCall(1200, () => {
          this.textoCodigo.setText(this.codigoPartida);
        });
      })
      .catch(() => {
        alert("No se pudo copiar el código.");
      });
  }

  // Método reutilizable para crear botones
  crearBoton(texto, x, y, ancho, alto, accion) {
    const fondo = this.add
      .rectangle(x, y, ancho, alto, 0x594477)
      .setStrokeStyle(1, 0xa98acb);

    fondo.setInteractive({ useHandCursor: true });

    this.add
      .text(x, y, texto, {
        fontSize: "15px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Efectos al pasar el ratón
    fondo.on("pointerover", () => {
      fondo.setFillStyle(0x8062a5);
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(0x594477);
    });

    // Ejecutamos la acción
    fondo.on("pointerdown", accion);

    return fondo;
  }
}
