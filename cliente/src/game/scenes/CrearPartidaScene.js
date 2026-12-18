import Phaser from "phaser";
import { socket } from "../../multiplayer/socket.js";
import aislarEntradaPhaser from "../utils/aislarEntradaPhaser.js";
import {
  navegarEscena,
  volverEscena,
} from "../utils/BrowserNavigation.js";
import centrarEscenaInterfaz from "../utils/centrarEscenaInterfaz.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";

export default class CrearPartidaScene extends Phaser.Scene {
  constructor() {
    super("CrearPartidaScene");

    // Evitamos crear varias partidas al mismo tiempo
    this.creandoPartida = false;

    // Guardamos el formulario del navegador
    this.formularioNombre = null;
    this.limpiarEntradaFormulario = null;
    this.limpiarSolicitudServidor = null;
    this.escenaCerrada = false;

    // Tipo de partida seleccionado
    this.tipoPartida = "privada";
    this.tipoPersonaje = "chica";
    this.nombreJugador = "";
    this.retomarFormulario = false;
  }

  init(datos = {}) {
    this.tipoPartida = datos.tipoPartida || "privada";
    this.tipoPersonaje = datos.tipoPersonaje || "chica";
    this.nombreJugador = datos.nombreJugador || "";
    this.retomarFormulario = Boolean(datos.formularioAbierto);
  }

  create() {
    conectarSonidosInterfaz(this);
    this.escenaCerrada = false;
    centrarEscenaInterfaz(this);

    // Título de la pantalla
    this.add
      .text(400, 110, "CREAR PARTIDA", {
        fontSize: "42px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Texto explicativo
    this.add
      .text(400, 175, "Elige el tipo de partida:", {
        fontSize: "22px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Opción de partida privada
    this.crearOpcion(
      "PRIVADA",
      "Invita a tus amigos mediante un código.",
      290,
      () => {
        // Guardamos el tipo de partida seleccionado
        this.tipoPartida = "privada";

        // Abrimos el formulario para escribir el nombre
        this.mostrarFormularioNombre();
      },
    );

    // Opción de partida pública
    this.crearOpcion(
      "PÚBLICA",
      "Otros jugadores podrán encontrar tu partida.",
      410,
      () => {
        // Guardamos el tipo de partida seleccionado
        this.tipoPartida = "publica";

        // Abrimos el mismo formulario de creación
        this.mostrarFormularioNombre();
      },
    );

    // Botón para regresar al menú
    this.crearBotonVolver();

    if (this.retomarFormulario) {
      this.mostrarFormularioNombre();
    }

    // Eliminamos el formulario si salimos de esta escena
    this.events.once("shutdown", () => {
      this.escenaCerrada = true;
      this.eliminarFormulario();
      if (!this.creandoPartida) {
        this.limpiarSolicitudServidor?.();
      }
    });
  }

  // ==========================================
  // MOSTRAR FORMULARIO DE NOMBRE Y PERSONAJE
  // ==========================================

  mostrarFormularioNombre() {
    // Evitamos abrir varios formularios
    if (this.formularioNombre) return;

    // Creamos el fondo oscuro
    const fondo = document.createElement("div");

    fondo.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(10, 7, 18, 0.85);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 9999;
      font-family: Georgia, serif;
    `;

    // Creamos la ventana del formulario
    const ventana = document.createElement("div");

    ventana.style.cssText = `
      width: 440px;
      max-width: 90%;
      padding: 30px;
      background: #302442;
      border: 2px solid #b58b55;
      border-radius: 8px;
      box-shadow: 0 0 30px rgba(0,0,0,0.5);
      text-align: center;
    `;

    ventana.innerHTML = `
      <h2 style="
        color: #f5d77a;
        font-size: 27px;
        margin: 0 0 12px;
      ">
        NUEVA PARTIDA
      </h2>

      <p style="
        color: #d8cce8;
        font-size: 16px;
        margin-bottom: 15px;
      ">
        ¿Cómo quieres que te llamemos?
      </p>

      <input
        id="nombreJugador"
        type="text"
        maxlength="15"
        placeholder="Escribe tu nombre..."
        autocomplete="off"
        style="
          width: 100%;
          padding: 13px;
          border: 2px solid #b58b55;
          border-radius: 4px;
          background: #f3e5c8;
          color: #594477;
          font-size: 16px;
          outline: none;
          box-sizing: border-box;
          margin-bottom: 20px;
        "
      >

      <p style="
        color: #f5d77a;
        font-size: 17px;
        font-weight: bold;
        margin-bottom: 12px;
      ">
        ELIGE TU PERSONAJE
      </p>

      <div style="
        display: flex;
        justify-content: center;
        gap: 15px;
        margin-bottom: 15px;
      ">
        <button id="elegirChica" type="button" style="
          flex: 1;
          padding: 15px 8px;
          border: 3px solid #b58b55;
          border-radius: 12px;
          background: #e8c5d5;
          color: #493324;
          font-size: 16px;
          font-weight: bold;
          cursor: pointer;
        ">
          👧 CHICA
        </button>

        <button id="elegirChico" type="button" style="
          flex: 1;
          padding: 15px 8px;
          border: 3px solid transparent;
          border-radius: 12px;
          background: #c5d8e8;
          color: #493324;
          font-size: 16px;
          font-weight: bold;
          cursor: pointer;
        ">
          👦 CHICO
        </button>
      </div>

      <p id="errorNombre" style="
        color: #ff9999;
        font-size: 13px;
        min-height: 16px;
        margin: 0 0 15px;
      "></p>

      <div style="
        display: flex;
        justify-content: center;
        gap: 12px;
      ">
        <button id="crearNombre" style="
          padding: 12px 25px;
          border: 1px solid #b58b55;
          border-radius: 25px;
          background: #594477;
          color: white;
          font-size: 15px;
          font-weight: bold;
          cursor: pointer;
        ">
          CREAR
        </button>

        <button id="cancelarNombre" style="
          padding: 12px 22px;
          border: none;
          border-radius: 25px;
          background: transparent;
          color: #d8cce8;
          font-size: 15px;
          font-weight: bold;
          cursor: pointer;
        ">
          CANCELAR
        </button>
      </div>
    `;

    fondo.appendChild(ventana);
    document.body.appendChild(fondo);

    this.formularioNombre = fondo;
    this.limpiarEntradaFormulario = aislarEntradaPhaser(fondo);

    // Seleccionamos los elementos del formulario
    const input = ventana.querySelector("#nombreJugador");
    const botonCrear = ventana.querySelector("#crearNombre");
    const botonCancelar = ventana.querySelector("#cancelarNombre");
    const botonChica = ventana.querySelector("#elegirChica");
    const botonChico = ventana.querySelector("#elegirChico");
    const mensajeError = ventana.querySelector("#errorNombre");

    input.value = this.nombreJugador;
    input.addEventListener("input", () => {
      this.nombreJugador = input.value;
    });

    let tipoPersonaje = this.tipoPersonaje;

    // Colocamos el cursor directamente en el campo del nombre
    input.focus();

    // Cambiamos el personaje seleccionado
    const seleccionarPersonaje = (tipo) => {
      tipoPersonaje = tipo;
      this.tipoPersonaje = tipo;

      // Actualizamos el aspecto de los botones
      botonChica.style.border =
        tipo === "chica" ? "3px solid #b58b55" : "3px solid transparent";

      botonChico.style.border =
        tipo === "chico" ? "3px solid #b58b55" : "3px solid transparent";
    };

    // Seleccionar chica
    botonChica.addEventListener("click", () => {
      seleccionarPersonaje("chica");
    });

    // Seleccionar chico
    botonChico.addEventListener("click", () => {
      seleccionarPersonaje("chico");
    });
    seleccionarPersonaje(tipoPersonaje);

    // Acción para crear la partida
    const confirmar = () => {
      const nombre = input.value
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      this.nombreJugador = nombre;

      // Comprobamos que el nombre no esté vacío
      if (!nombre) {
        mensajeError.textContent = "Introduce un nombre para continuar.";
        input.focus();
        return;
      }

      // Cerramos el formulario y enviamos los datos al servidor
      this.eliminarFormulario();
      this.crearPartida(nombre, tipoPersonaje);
    };

    // Botón CREAR
    botonCrear.addEventListener("click", confirmar);

    // También permitimos confirmar pulsando Enter
    input.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter") {
        confirmar();
      }
    });

    // Botón CANCELAR
    botonCancelar.addEventListener("click", () => {
      this.eliminarFormulario();
    });
  }

  // ==========================================
  // ELIMINAR FORMULARIO
  // ==========================================

  eliminarFormulario() {
    if (this.formularioNombre) {
      this.limpiarEntradaFormulario?.();
      this.limpiarEntradaFormulario = null;
      this.formularioNombre.remove();
      this.formularioNombre = null;
    }
  }

  obtenerEstadoNavegacion() {
    return {
      tipoPartida: this.tipoPartida,
      tipoPersonaje: this.tipoPersonaje,
      nombreJugador:
        this.formularioNombre?.querySelector("#nombreJugador")?.value ||
        this.nombreJugador,
      formularioAbierto: Boolean(this.formularioNombre),
    };
  }

  // ==========================================
  // CREAR PARTIDA
  // ==========================================

  crearPartida(nombre, tipoPersonaje) {
    // Evitamos crear varias partidas al mismo tiempo
    if (this.creandoPartida) return;

    // Comprobamos la conexión con el servidor
    if (!socket.connected) {
      alert("No hay conexión con el servidor. Inténtalo de nuevo.");
      return;
    }

    this.creandoPartida = true;

    let alCrearPartida;
    let alErrorPartida;
    let alDesconectar;
    const limpiarSolicitud = () => {
      socket.off("partida-creada", alCrearPartida);
      socket.off("error-partida", alErrorPartida);
      socket.off("disconnect", alDesconectar);
      if (this.limpiarSolicitudServidor === limpiarSolicitud) {
        this.limpiarSolicitudServidor = null;
      }
    };

    alCrearPartida = (datos) => {
      limpiarSolicitud();
      this.creandoPartida = false;
      if (this.escenaCerrada) {
        socket.emit("salir-partida");
        return;
      }

      console.log("¡Partida creada correctamente!");
      console.log("Código de invitación:", datos.codigo);
      console.log("Jugadores:", datos.jugadores);
      console.log("Personaje elegido:", tipoPersonaje);
      console.log("Tipo de partida:", this.tipoPartida);

      // Abrimos la sala de espera con los datos recibidos
      navegarEscena(this, "SalaEsperaScene", {
        codigo: datos.codigo,
        jugadores: datos.jugadores,
      });
    };

    alErrorPartida = (datos) => {
      limpiarSolicitud();
      this.creandoPartida = false;
      if (!this.escenaCerrada) alert(datos.mensaje);
    };

    alDesconectar = () => {
      limpiarSolicitud();
      this.creandoPartida = false;
      if (!this.escenaCerrada) {
        alert("Se perdió la conexión con el servidor.");
      }
    };

    this.limpiarSolicitudServidor = limpiarSolicitud;
    socket.on("partida-creada", alCrearPartida);
    socket.on("error-partida", alErrorPartida);
    socket.on("disconnect", alDesconectar);

    // Enviamos todos los datos al servidor
    socket.emit("crear-partida", {
      nombre: nombre,
      tipo: tipoPersonaje,
      tipoPartida: this.tipoPartida,
    });
  }

  // ==========================================
  // CREAR OPCIONES DE PARTIDA
  // ==========================================

  crearOpcion(titulo, descripcion, posicionY, accion) {
    const fondo = this.add.rectangle(400, posicionY, 450, 90, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    this.add
      .text(400, posicionY - 15, titulo, {
        fontSize: "25px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(400, posicionY + 20, descripcion, {
        fontSize: "15px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Efectos al pasar el ratón
    fondo.on("pointerover", () => {
      fondo.setFillStyle(0x8062a5);
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(0x594477);
    });

    // Acción al pulsar
    fondo.on("pointerdown", accion);
  }

  // ==========================================
  // BOTÓN VOLVER AL MENÚ
  // ==========================================

  crearBotonVolver() {
    const boton = this.add
      .text(400, 540, "← VOLVER AL MENÚ", {
        fontSize: "18px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    boton.setInteractive({ useHandCursor: true });

    boton.on("pointerdown", () => {
      volverEscena(this, "MenuScene");
    });
  }
}
