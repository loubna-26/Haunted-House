import Phaser from "phaser";
import { socket } from "../multiplayer/socket.js";

export default class CrearPartidaScene extends Phaser.Scene {
  constructor() {
    super("CrearPartidaScene");

    this.creandoPartida = false;
    this.formularioNombre = null;
  }

  create() {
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
        this.mostrarFormularioNombre();
      },
    );

    // Opción de partida pública
    this.crearOpcion(
      "PÚBLICA",
      "Otros jugadores podrán encontrar tu partida.",
      410,
      () => {
        console.log("Las partidas públicas todavía no están implementadas.");
      },
    );

    // Botón para regresar al menú
    this.crearBotonVolver();

    // Eliminamos el formulario si salimos de esta escena
    this.events.once("shutdown", () => {
      this.eliminarFormulario();
    });
  }

  // Mostramos nuestro formulario personalizado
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
      width: 420px;
      max-width: 90%;
      padding: 35px;
      background: #f3e5c8;
      border: 3px solid #9a653c;
      border-radius: 18px;
      box-shadow: 0 0 25px rgba(0,0,0,0.6);
      text-align: center;
    `;

    ventana.innerHTML = `
      <h2 style="
        color: #76502f;
        font-size: 27px;
        margin: 0 0 12px;
      ">
        NUEVA PARTIDA
      </h2>

      <p style="
        color: #594477;
        font-size: 16px;
        margin-bottom: 25px;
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
          border: 2px solid #9a653c;
          border-radius: 9px;
          background: #fffaf0;
          color: #493324;
          font-size: 16px;
          outline: none;
          box-sizing: border-box;
          margin-bottom: 12px;
        "
      >

      <p id="errorNombre" style="
        color: #a33a32;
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
          border: none;
          border-radius: 25px;
          background: #98602e;
          color: white;
          font-size: 15px;
          font-weight: bold;
          cursor: pointer;
        ">
          CREAR
        </button>

        <button id="cancelarNombre" style="
          padding: 12px 22px;
          border: 2px solid #98602e;
          border-radius: 25px;
          background: #e8d2b0;
          color: #59402c;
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

    // Seleccionamos los elementos del formulario
    const input = ventana.querySelector("#nombreJugador");
    const botonCrear = ventana.querySelector("#crearNombre");
    const botonCancelar = ventana.querySelector("#cancelarNombre");
    const mensajeError = ventana.querySelector("#errorNombre");

    // Colocamos el cursor directamente en el campo
    input.focus();

    // Acción para crear la partida
    const confirmar = () => {
      const nombre = input.value.trim();

      // Comprobamos que el nombre no esté vacío
      if (!nombre) {
        mensajeError.textContent = "Introduce un nombre para continuar.";
        input.focus();
        return;
      }

      this.eliminarFormulario();
      this.crearPartidaPrivada(nombre);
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

  // Eliminamos el formulario del navegador
  eliminarFormulario() {
    if (this.formularioNombre) {
      this.formularioNombre.remove();
      this.formularioNombre = null;
    }
  }

  // Creamos una partida privada y nos comunicamos con el servidor
  crearPartidaPrivada(nombre) {
    // Evitamos crear varias partidas al mismo tiempo
    if (this.creandoPartida) return;

    // Comprobamos la conexión con el servidor
    if (!socket.connected) {
      alert("No hay conexión con el servidor. Inténtalo de nuevo.");
      return;
    }

    this.creandoPartida = true;

    // Escuchamos la respuesta del servidor
    socket.once("partida-creada", (datos) => {
      console.log("¡Partida creada correctamente!");
      console.log("Código de invitación:", datos.codigo);
      console.log("Jugadores:", datos.jugadores);

      // Abrimos la sala de espera con los datos recibidos
      this.scene.start("SalaEsperaScene", {
        codigo: datos.codigo,
        jugadores: datos.jugadores,
      });
    });

    // Escuchamos posibles errores
    socket.once("error-partida", (datos) => {
      this.creandoPartida = false;
      alert(datos.mensaje);
    });

    // Enviamos la petición al servidor
    socket.emit("crear-partida", {
      nombre: nombre,
    });
  }

  // Método para crear las opciones de partida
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

  // Método para crear el botón de volver
  crearBotonVolver() {
    const boton = this.add
      .text(400, 540, "← VOLVER AL MENÚ", {
        fontSize: "18px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    boton.setInteractive({ useHandCursor: true });

    boton.on("pointerdown", () => {
      this.scene.start("MenuScene");
    });
  }
}
