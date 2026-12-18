import Phaser from "phaser";
import { socket } from "../../multiplayer/socket.js";
import aislarEntradaPhaser from "../utils/aislarEntradaPhaser.js";
import {
  navegarEscena,
  volverEscena,
} from "../utils/BrowserNavigation.js";
import centrarEscenaInterfaz from "../utils/centrarEscenaInterfaz.js";
import { conectarSonidosInterfaz } from "../audio/ControlSonidoGlobal.js";

export default class CodigoInvitacionScene extends Phaser.Scene {
  constructor() {
    super("CodigoInvitacionScene");

    // Guardamos el código y el estado del formulario
    this.codigo = "";
    this.formularioAbierto = false;
    this.solicitudEnviada = false;
    this.formularioNombre = null;
    this.limpiarEntradaFormulario = null;
    this.nombreJugador = "";
    this.tipoPersonaje = "chica";
    this.retomarFormularioNombre = false;
  }

  init(datos = {}) {
    this.codigo = datos.codigo || "";
    this.nombreJugador = datos.nombreJugador || "";
    this.tipoPersonaje = datos.tipoPersonaje || "chica";
    this.retomarFormularioNombre = Boolean(datos.formularioAbierto);
    this.formularioAbierto = false;
    this.solicitudEnviada = false;
  }

  create() {
    conectarSonidosInterfaz(this);
    centrarEscenaInterfaz(this);

    // Título de la pantalla
    this.add
      .text(400, 130, "UNIRSE A PARTIDA", {
        fontSize: "38px",
        color: "#f5d77a",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Instrucciones
    this.add
      .text(400, 200, "Introduce el código que te ha enviado tu amigo.", {
        fontSize: "17px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    // Fondo del espacio para introducir el código
    this.add.rectangle(400, 290, 280, 65, 0xffffff);

    // Texto donde aparecerá el código
    this.codigoTexto = this.add
      .text(400, 290, "______", {
        fontSize: "30px",
        color: "#594477",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Texto para mostrar mensajes de error
    this.textoError = this.add
      .text(400, 350, "", {
        fontSize: "15px",
        color: "#ff7777",
        align: "center",
      })
      .setOrigin(0.5);
    this.actualizarCodigoTexto();

    // ======================================
    // ESCRIBIR Y PEGAR EL CÓDIGO
    // ======================================

    // Escuchamos las teclas que pulsa el jugador
    this.eventoTeclado = (evento) => {
      if (this.formularioAbierto) return;

      // Borrar el último carácter
      if (evento.key === "Backspace") {
        evento.preventDefault();
        this.codigo = this.codigo.slice(0, -1);
      }

      // Añadir letras o números al código
      else if (/^[A-HJ-NP-Z2-9]$/i.test(evento.key)) {
        if (this.codigo.length < 6) {
          this.codigo += evento.key.toUpperCase();
        }
      }

      // Actualizamos el código en pantalla
      this.actualizarCodigoTexto();
    };

    this.input.keyboard.on("keydown", this.eventoTeclado);

    // Permitimos pegar el código con Ctrl + V
    this.eventoPegar = (evento) => {
      if (this.formularioAbierto) return;

      const textoPegado = evento.clipboardData?.getData("text");

      if (!textoPegado) return;

      evento.preventDefault();

      this.codigo = textoPegado
        .trim()
        .toUpperCase()
        .replace(/[^A-HJ-NP-Z2-9]/g, "")
        .slice(0, 6);

      this.actualizarCodigoTexto();
    };

    document.addEventListener("paste", this.eventoPegar, true);

    // ======================================
    // EVENTOS DEL SERVIDOR
    // ======================================

    // Confirmación individual cuando el jugador se une
    this.eventoPartidaUnida = (datos) => {
      console.log("Unión confirmada:", datos);

      // Comprobamos que la confirmación corresponde a nuestro código
      if (datos.codigo !== this.codigo) return;

      // Evitamos procesar dos confirmaciones
      if (!this.solicitudEnviada) return;

      this.solicitudEnviada = false;

      // Cerramos el formulario
      this.eliminarFormulario();

      console.log("Jugadores conectados:", datos.jugadores);

      // Entramos en la sala de espera
      navegarEscena(this, "SalaEsperaScene", {
        codigo: datos.codigo,
        jugadores: datos.jugadores,
      });
    };

    socket.on("partida-unida", this.eventoPartidaUnida);

    // Recibimos los posibles errores
    this.eventoErrorPartida = (datos) => {
      console.error("Error al unirse:", datos.mensaje);

      this.solicitudEnviada = false;

      // Mostramos el error dentro del formulario
      if (this.formularioNombre) {
        const error = this.formularioNombre.querySelector("#errorNombre");
        const boton = this.formularioNombre.querySelector("#botonEntrar");

        if (error) {
          error.textContent = datos.mensaje;
        }

        // Permitimos volver a intentarlo
        if (boton) {
          boton.disabled = false;
          boton.textContent = "✦ ENTRAR EN LA MANSIÓN ✦";
        }
      } else {
        this.textoError.setText(datos.mensaje);
      }
    };

    socket.on("error-partida", this.eventoErrorPartida);

    // ======================================
    // BOTONES
    // ======================================

    // Botón continuar
    this.crearBoton("CONTINUAR", 420, () => {
      if (this.formularioAbierto) return;

      // Comprobamos que el código tenga seis caracteres
      if (this.codigo.length !== 6) {
        this.textoError.setText("Debes introducir los 6 caracteres.");
        return;
      }

      // Comprobamos la conexión con el servidor
      if (!socket.connected) {
        this.textoError.setText("No hay conexión con el servidor.");
        return;
      }

      // Abrimos el formulario personalizado
      this.mostrarFormularioNombre();
    });

    // Botón volver
    this.crearBoton("VOLVER", 500, () => {
      if (this.solicitudEnviada) return;

      volverEscena(this, "UnirsePartidaScene");
    });

    if (this.retomarFormularioNombre) {
      this.mostrarFormularioNombre();
    }

    // ======================================
    // LIMPIAR EVENTOS AL SALIR
    // ======================================

    this.events.once("shutdown", () => {
      this.input.keyboard.off("keydown", this.eventoTeclado);

      document.removeEventListener("paste", this.eventoPegar, true);

      socket.off("partida-unida", this.eventoPartidaUnida);
      socket.off("error-partida", this.eventoErrorPartida);

      this.eliminarFormulario();
    });
  }

  // ======================================
  // ACTUALIZAR EL CÓDIGO EN PANTALLA
  // ======================================

  actualizarCodigoTexto() {
    this.codigoTexto.setText(this.codigo.padEnd(6, "_"));
    this.textoError.setText("");
  }

  // ======================================
  // FORMULARIO PERSONALIZADO DEL NOMBRE
  // ======================================

  mostrarFormularioNombre() {
    if (this.formularioAbierto) return;

    this.formularioAbierto = true;

    // Creamos el fondo oscuro
    const fondo = document.createElement("div");

    Object.assign(fondo.style, {
      position: "fixed",
      inset: "0",
      background: "rgba(15, 10, 30, 0.85)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: "9999",
      fontFamily: "Georgia, serif",
    });

    // Creamos la ventana del formulario
    const ventana = document.createElement("div");

    Object.assign(ventana.style, {
      width: "420px",
      maxWidth: "90%",
      maxHeight: "90vh",
      overflowY: "auto",
      padding: "25px",
      background: "#302442",
      border: "2px solid #b58b55",
      borderRadius: "8px",
      textAlign: "center",
      boxShadow: "0 0 30px rgba(0,0,0,0.5)",
    });

    // Título
    const titulo = document.createElement("h2");
    titulo.textContent = "✦ IDENTIFÍCATE ✦";

    Object.assign(titulo.style, {
      color: "#f5d77a",
      fontSize: "23px",
      marginBottom: "12px",
    });

    // Descripción
    const descripcion = document.createElement("p");
    descripcion.textContent = "¿Cómo te llamas, aventurero?";

    Object.assign(descripcion.style, {
      color: "#d8cce8",
      fontSize: "15px",
      marginBottom: "18px",
    });

    // Campo para escribir el nombre
    const campoNombre = document.createElement("input");

    campoNombre.type = "text";
    campoNombre.placeholder = "Escribe tu nombre...";
    campoNombre.maxLength = 15;
    campoNombre.value = this.nombreJugador;
    campoNombre.addEventListener("input", () => {
      this.nombreJugador = campoNombre.value;
    });

    Object.assign(campoNombre.style, {
      width: "100%",
      padding: "13px",
      boxSizing: "border-box",
      background: "#f3e5c8",
      border: "2px solid #b58b55",
      borderRadius: "4px",
      color: "#594477",
      fontSize: "16px",
      textAlign: "center",
      outline: "none",
      marginBottom: "18px",
    });

    // ======================================
    // SELECCIÓN DEL PERSONAJE
    // ======================================

    // Texto para elegir personaje
    const textoPersonaje = document.createElement("p");
    textoPersonaje.textContent = "ELIGE TU PERSONAJE";

    Object.assign(textoPersonaje.style, {
      color: "#f5d77a",
      fontSize: "16px",
      fontWeight: "bold",
      marginBottom: "12px",
    });

    // Contenedor de los dos botones
    const contenedorPersonajes = document.createElement("div");

    Object.assign(contenedorPersonajes.style, {
      display: "flex",
      justifyContent: "center",
      gap: "12px",
      marginBottom: "18px",
    });

    // Botón para elegir chica
    const botonChica = document.createElement("button");

    botonChica.type = "button";
    botonChica.textContent = "👧 CHICA";

    Object.assign(botonChica.style, {
      flex: "1",
      padding: "13px 8px",
      background: "#e8c5d5",
      color: "#493324",
      border: "3px solid #b58b55",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
      fontSize: "15px",
    });

    // Botón para elegir chico
    const botonChico = document.createElement("button");

    botonChico.type = "button";
    botonChico.textContent = "👦 CHICO";

    Object.assign(botonChico.style, {
      flex: "1",
      padding: "13px 8px",
      background: "#c5d8e8",
      color: "#493324",
      border: "3px solid transparent",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
      fontSize: "15px",
    });

    // Añadimos los botones al contenedor
    contenedorPersonajes.append(botonChica, botonChico);

    let tipoPersonaje = this.tipoPersonaje;

    // Función para cambiar el personaje seleccionado
    const seleccionarPersonaje = (tipo) => {
      tipoPersonaje = tipo;
      this.tipoPersonaje = tipo;

      // Marcamos visualmente el personaje seleccionado
      botonChica.style.border =
        tipo === "chica" ? "3px solid #b58b55" : "3px solid transparent";

      botonChico.style.border =
        tipo === "chico" ? "3px solid #b58b55" : "3px solid transparent";
    };

    // Evento para seleccionar chica
    botonChica.addEventListener("click", () => {
      seleccionarPersonaje("chica");
    });

    // Evento para seleccionar chico
    botonChico.addEventListener("click", () => {
      seleccionarPersonaje("chico");
    });
    seleccionarPersonaje(tipoPersonaje);

    // ======================================
    // MENSAJE DE ERROR
    // ======================================

    const error = document.createElement("p");
    error.id = "errorNombre";

    Object.assign(error.style, {
      color: "#ff9999",
      fontSize: "13px",
      minHeight: "18px",
      marginBottom: "15px",
    });

    // ======================================
    // BOTÓN PARA ENTRAR
    // ======================================

    const botonEntrar = document.createElement("button");

    botonEntrar.id = "botonEntrar";
    botonEntrar.textContent = "✦ ENTRAR EN LA MANSIÓN ✦";

    Object.assign(botonEntrar.style, {
      width: "100%",
      padding: "13px",
      background: "#594477",
      color: "#ffffff",
      border: "1px solid #b58b55",
      borderRadius: "4px",
      cursor: "pointer",
      fontWeight: "bold",
      fontSize: "13px",
      marginBottom: "12px",
    });

    // Botón para cancelar
    const botonCancelar = document.createElement("button");
    botonCancelar.textContent = "CANCELAR";

    Object.assign(botonCancelar.style, {
      background: "transparent",
      color: "#d8cce8",
      border: "none",
      cursor: "pointer",
      padding: "8px",
      fontSize: "13px",
    });

    // Añadimos todos los elementos a la ventana
    ventana.append(
      titulo,
      descripcion,
      campoNombre,
      textoPersonaje,
      contenedorPersonajes,
      error,
      botonEntrar,
      botonCancelar,
    );

    fondo.appendChild(ventana);
    document.body.appendChild(fondo);

    this.formularioNombre = fondo;
    this.limpiarEntradaFormulario = aislarEntradaPhaser(fondo);

    // ======================================
    // ENVIAR SOLICITUD AL SERVIDOR
    // ======================================

    // Función para enviar la solicitud
    const confirmar = () => {
      const nombre = campoNombre.value
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      // Comprobamos que el nombre no esté vacío
      if (!nombre) {
        error.textContent = "Introduce tu nombre para continuar.";
        campoNombre.focus();
        return;
      }

      // Comprobamos la conexión
      if (!socket.connected) {
        error.textContent = "No hay conexión con el servidor.";
        return;
      }

      // Evitamos enviar varias solicitudes
      if (this.solicitudEnviada) return;

      this.solicitudEnviada = true;
      botonEntrar.disabled = true;
      botonEntrar.textContent = "CONECTANDO...";

      // Enviamos el código, el nombre y el personaje elegido
      socket.emit("unirse-partida", {
        codigo: this.codigo,
        nombre: nombre,
        tipo: tipoPersonaje,
      });

      console.log("Solicitud enviada para unirse:", this.codigo);
      console.log("Personaje elegido:", tipoPersonaje);
    };

    // Botón para entrar
    botonEntrar.addEventListener("click", confirmar);

    // También permitimos pulsar Enter
    campoNombre.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter") {
        confirmar();
      }
    });

    // Botón cancelar
    botonCancelar.addEventListener("click", () => {
      if (this.solicitudEnviada) return;

      this.eliminarFormulario();
    });

    campoNombre.focus();
  }

  // ======================================
  // ELIMINAR EL FORMULARIO
  // ======================================

  eliminarFormulario() {
    if (this.formularioNombre) {
      this.limpiarEntradaFormulario?.();
      this.limpiarEntradaFormulario = null;
      this.formularioNombre.remove();
      this.formularioNombre = null;
    }

    this.formularioAbierto = false;
  }

  obtenerEstadoNavegacion() {
    return {
      codigo: this.codigo,
      nombreJugador:
        this.formularioNombre?.querySelector("input")?.value ||
        this.nombreJugador,
      tipoPersonaje: this.tipoPersonaje,
      formularioAbierto: Boolean(this.formularioAbierto),
    };
  }

  // ======================================
  // CREAR BOTONES
  // ======================================

  crearBoton(texto, posicionY, accion) {
    const fondo = this.add.rectangle(400, posicionY, 220, 50, 0x594477);

    fondo.setInteractive({ useHandCursor: true });

    this.add
      .text(400, posicionY, texto, {
        fontSize: "20px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    fondo.on("pointerover", () => {
      fondo.setFillStyle(0x8062a5);
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(0x594477);
    });

    fondo.on("pointerdown", accion);
  }
}
