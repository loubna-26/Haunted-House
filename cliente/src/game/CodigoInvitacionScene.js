import Phaser from "phaser";

export default class CodigoInvitacionScene extends Phaser.Scene {
  constructor() {
    super("CodigoInvitacionScene");
  }

  create() {
    // Guardamos el código que escribe el jugador
    this.codigo = "";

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

    // Escuchamos las teclas que pulsa el jugador
    this.input.keyboard.on("keydown", (evento) => {
      // Borrar el último carácter
      if (evento.key === "Backspace") {
        this.codigo = this.codigo.slice(0, -1);
      }

      // Añadir letras o números al código
      else if (/^[a-zA-Z0-9]$/.test(evento.key)) {
        if (this.codigo.length < 6) {
          this.codigo += evento.key.toUpperCase();
        }
      }

      // Actualizar el código que aparece en pantalla
      this.codigoTexto.setText(this.codigo.padEnd(6, "_"));
    });

    // Botón continuar
    this.crearBoton("CONTINUAR", 410, () => {
      if (this.codigo.length === 6) {
        console.log("Código introducido:", this.codigo);
      } else {
        console.log("Debes introducir los 6 caracteres.");
      }
    });

    // Botón volver
    this.crearBoton("VOLVER", 500, () => {
      this.scene.start("UnirsePartidaScene");
    });
  }

  // Método reutilizable para crear botones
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

    // Cambiar el color al pasar el ratón
    fondo.on("pointerover", () => {
      fondo.setFillStyle(0x8062a5);
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(0x594477);
    });

    // Ejecutar la acción del botón
    fondo.on("pointerdown", accion);
  }
}
