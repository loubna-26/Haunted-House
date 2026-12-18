import Phaser from "phaser";
import { socket } from "../../multiplayer/socket.js";
import aislarEntradaPhaser from "../utils/aislarEntradaPhaser.js";
import {
  navegarEscena,
  volverEscena,
} from "../utils/BrowserNavigation.js";
import centrarEscenaInterfaz from "../utils/centrarEscenaInterfaz.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";

export default class UnirsePartidaScene extends Phaser.Scene {
  constructor() {
    super("UnirsePartidaScene");

    this.formulario = null;
    this.limpiarEntradaFormulario = null;
    this.limpiarSolicitudServidor = null;
    this.busquedaEnCurso = false;
    this.busquedaCancelada = false;
    this.escenaCerrada = false;
    this.nombreAleatorio = "";
    this.tipoPersonaje = "chica";
    this.retomarFormularioAleatorio = false;
  }

  init(datos = {}) {
    this.nombreAleatorio = datos.nombreAleatorio || "";
    this.tipoPersonaje = datos.tipoPersonaje || "chica";
    this.retomarFormularioAleatorio = Boolean(
      datos.formularioAleatorioAbierto,
    );
  }

  create() {
    conectarSonidosInterfaz(this);
    this.escenaCerrada = false;
    centrarEscenaInterfaz(this);

    // Título de la pantalla
    this.add
      .text(400, 110, "UNIRSE A PARTIDA", {
        fontSize: "40px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Texto explicativo
    this.add
      .text(400, 175, "¿Cómo quieres jugar?", {
        fontSize: "22px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Opción para introducir un código
    this.crearOpcion(
      "PARTIDA PRIVADA",
      "Entra utilizando el código de un amigo.",
      290,
      () => {
        navegarEscena(this, "CodigoInvitacionScene");
      },
    );

    // Opción para buscar una partida aleatoria
    this.crearOpcion(
      "PARTIDA ALEATORIA",
      "Busca otros jugadores disponibles.",
      410,
      () => {
        this.mostrarFormularioAleatorio();
      },
    );

    // Botón para volver al menú
    this.crearBotonVolver();

    if (this.retomarFormularioAleatorio) {
      this.mostrarFormularioAleatorio();
    }

    this.events.once("shutdown", () => {
      this.escenaCerrada = true;
      this.busquedaCancelada = true;
      this.eliminarFormulario();
      if (!this.busquedaEnCurso) {
        this.limpiarSolicitudServidor?.();
      }
    });
  }

  // Método reutilizable para crear las opciones
  crearOpcion(titulo, descripcion, posicionY, accion) {
    const fondo = this.add.rectangle(400, posicionY, 450, 90, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    // Título de la opción
    this.add
      .text(400, posicionY - 15, titulo, {
        fontSize: "24px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Descripción de la opción
    this.add
      .text(400, posicionY + 20, descripcion, {
        fontSize: "15px",
        color: "#ffffff",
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

  // Mostrar formulario para buscar una partida aleatoria
  mostrarFormularioAleatorio() {
    // Evitar abrir varios formularios
    if (this.formulario) return;

    // Crear el formulario HTML
    this.formulario = document.createElement("div");

    this.formulario.style.position = "absolute";
    this.formulario.style.top = "50%";
    this.formulario.style.left = "50%";
    this.formulario.style.transform = "translate(-50%, -50%)";
    this.formulario.style.background = "#352747";
    this.formulario.style.padding = "25px";
    this.formulario.style.borderRadius = "12px";
    this.formulario.style.width = "320px";
    this.formulario.style.textAlign = "center";
    this.formulario.style.color = "white";
    this.formulario.style.zIndex = "1000";

    this.formulario.innerHTML = `
      <h2 style="color:#f5d77a; margin-bottom:15px;">
        PARTIDA ALEATORIA
      </h2>

      <p style="margin-bottom:15px;">
        Introduce tu nombre y elige tu personaje.
      </p>

      <input
        id="nombreAleatorio"
        type="text"
        maxlength="15"
        placeholder="Tu nombre"
        style="
          width:100%;
          padding:10px;
          margin-bottom:15px;
          border-radius:6px;
          border:none;
          box-sizing:border-box;
        "
      >

      <select
        id="personajeAleatorio"
        style="
          width:100%;
          padding:10px;
          margin-bottom:20px;
          border-radius:6px;
        "
      >
        <option value="chica">Chica</option>
        <option value="chico">Chico</option>
      </select>

      <button
        id="buscarAleatorio"
        style="
          width:100%;
          padding:11px;
          background:#f5d77a;
          color:#352747;
          border:none;
          border-radius:6px;
          font-weight:bold;
          cursor:pointer;
        "
      >
        BUSCAR PARTIDA
      </button>

      <button
        id="cancelarAleatorio"
        style="
          width:100%;
          padding:10px;
          margin-top:10px;
          background:#594477;
          color:white;
          border:none;
          border-radius:6px;
          cursor:pointer;
        "
      >
        CANCELAR
      </button>

      <p
        id="mensajeAleatorio"
        style="margin-top:15px; color:#f5d77a;"
      ></p>
    `;

    // Añadir el formulario a la pantalla
    document.getElementById("game").appendChild(this.formulario);
    this.limpiarEntradaFormulario = aislarEntradaPhaser(this.formulario);
    this.formularioAleatorioAbierto = true;

    const campoNombre = this.formulario.querySelector("#nombreAleatorio");
    const selectorPersonaje = this.formulario.querySelector(
      "#personajeAleatorio",
    );
    campoNombre.value = this.nombreAleatorio;
    selectorPersonaje.value = this.tipoPersonaje;
    campoNombre.addEventListener("input", () => {
      this.nombreAleatorio = campoNombre.value;
    });
    selectorPersonaje.addEventListener("change", () => {
      this.tipoPersonaje = selectorPersonaje.value;
    });

    // Botón para buscar partida
    document.getElementById("buscarAleatorio").addEventListener("click", () => {
      this.buscarPartidaAleatoria();
    });

    // Botón para cancelar
    document
      .getElementById("cancelarAleatorio")
      .addEventListener("click", () => {
        this.busquedaCancelada = true;
        this.eliminarFormulario();
      });
  }

  // Enviar la solicitud al servidor
  buscarPartidaAleatoria() {
    if (this.busquedaEnCurso) return;

    const nombre = document
      .getElementById("nombreAleatorio")
      .value.replace(/[\u0000-\u001f\u007f]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    const tipo = document.getElementById("personajeAleatorio").value;

    const mensaje = document.getElementById("mensajeAleatorio");
    const boton = document.getElementById("buscarAleatorio");

    // Comprobar que el jugador ha escrito un nombre
    if (!nombre) {
      mensaje.textContent = "Escribe tu nombre para continuar.";
      return;
    }

    // Comprobar la conexión con el servidor
    if (!socket.connected) {
      mensaje.textContent = "No hay conexión con el servidor.";
      return;
    }

    // Evitar pulsar varias veces el botón
    boton.disabled = true;
    boton.textContent = "BUSCANDO...";

    mensaje.textContent = "Buscando jugadores disponibles...";

    this.busquedaEnCurso = true;
    this.busquedaCancelada = false;

    let alEncontrarPartida;
    let alErrorPartida;
    let alDesconectar;
    let temporizadorBusqueda = null;
    const limpiarSolicitud = () => {
      if (temporizadorBusqueda !== null) {
        clearTimeout(temporizadorBusqueda);
        temporizadorBusqueda = null;
      }

      socket.off("partida-encontrada", alEncontrarPartida);
      socket.off("error-partida", alErrorPartida);
      socket.off("disconnect", alDesconectar);
      if (this.limpiarSolicitudServidor === limpiarSolicitud) {
        this.limpiarSolicitudServidor = null;
      }
    };

    alEncontrarPartida = (datos) => {
      limpiarSolicitud();
      this.busquedaEnCurso = false;
      if (this.busquedaCancelada || this.escenaCerrada) {
        socket.emit("salir-partida");
        return;
      }

      this.eliminarFormulario();

      // Entrar en la sala de espera
      navegarEscena(this, "SalaEsperaScene", {
        codigo: datos.codigo,
        jugadores: datos.jugadores,
      });
    };

    alErrorPartida = (datos) => {
      limpiarSolicitud();
      this.busquedaEnCurso = false;
      if (this.formulario) {
        mensaje.textContent =
          datos.mensaje || "No se ha podido encontrar una partida.";

        boton.disabled = false;
        boton.textContent = "BUSCAR PARTIDA";
      }
    };

    alDesconectar = () => {
      limpiarSolicitud();
      this.busquedaEnCurso = false;
      if (this.formulario) {
        mensaje.textContent = "Se perdió la conexión con el servidor.";
        boton.disabled = false;
        boton.textContent = "BUSCAR PARTIDA";
      }
    };

    temporizadorBusqueda = setTimeout(() => {
      limpiarSolicitud();
      this.busquedaEnCurso = false;
      socket.emit("salir-partida");

      if (!this.formulario) return;

      mensaje.textContent =
        "El servidor no respondió. Comprueba la conexión e inténtalo de nuevo.";
      boton.disabled = false;
      boton.textContent = "BUSCAR PARTIDA";
    }, 10000);

    this.limpiarSolicitudServidor = limpiarSolicitud;
    socket.on("partida-encontrada", alEncontrarPartida);
    socket.on("error-partida", alErrorPartida);
    socket.on("disconnect", alDesconectar);

    // Solicitar al servidor una partida pública
    socket.emit("buscar-partida-aleatoria", {
      nombre: nombre,
      tipo: tipo,
    });
  }

  // Eliminar el formulario
  eliminarFormulario() {
    if (this.formulario) {
      this.limpiarEntradaFormulario?.();
      this.limpiarEntradaFormulario = null;
      this.formulario.remove();
      this.formulario = null;
    }
    this.formularioAleatorioAbierto = false;
  }

  obtenerEstadoNavegacion() {
    return {
      nombreAleatorio:
        this.formulario?.querySelector("#nombreAleatorio")?.value ||
        this.nombreAleatorio,
      tipoPersonaje:
        this.formulario?.querySelector("#personajeAleatorio")?.value ||
        this.tipoPersonaje,
      formularioAleatorioAbierto: Boolean(this.formulario),
    };
  }

  // Método para regresar al menú principal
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

  // Limpiar el formulario al salir de la pantalla
  shutdown() {
    this.eliminarFormulario();
  }
}
