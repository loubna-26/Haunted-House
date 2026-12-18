import Phaser from "phaser";

export default class Player {
  constructor(scene, x, y, tipo, opciones = {}) {
    this.scene = scene;
    this.tipo = tipo;

    // Guardamos los datos del jugador
    this.nombre = opciones.nombre || "Jugador";
    this.color = opciones.color || 0xb58be8;
    this.controlable = opciones.controlable ?? true;

    // Sistema de vidas
    this.vidas = opciones.vidas ?? 3;
    this.eliminado = opciones.eliminado ?? false;

    // Definimos las filas de animación según el personaje
    const filas =
      tipo === "chico"
        ? { abajo: 0, izquierda: 1, derecha: 2, arriba: 3 }
        : { abajo: 0, arriba: 1, izquierda: 2, derecha: 3 };

    this.filas = filas;

    // Creamos las animaciones
    this.crearAnimaciones(filas);

    // Creamos el personaje
    this.sprite = scene.add.sprite(x, y, tipo);
    this.sprite.setScale(0.25);
    this.sprite.setOrigin(0.5, 0.85);
    this.sprite.setBlendMode(Phaser.BlendModes.NORMAL);
    this.sprite.setDepth(5);
    this.posicionObjetivo = { x, y };

    // Indicador de color bajo los pies
    this.indicadorColor = scene.add.ellipse(x, y + 3, 20, 7, this.color, 0.9);
    this.indicadorColor.setDepth(4);

    // Nombre del jugador
    this.textoNombre = scene.add.text(x, y - 48, this.nombre, {
      fontSize: "13px",
      color: "#ffffff",
      fontStyle: "bold",
      backgroundColor: Phaser.Display.Color.IntegerToColor(this.color).rgba,
      padding: { x: 6, y: 4 },
    });

    this.textoNombre.setOrigin(0.5);
    this.textoNombre.setDepth(10);

    // Corazones que representan las vidas
    this.textoVidas = scene.add.text(x, y - 70, this.obtenerCorazones(), {
      fontSize: "16px",
      color: "#ffffff",
    });

    this.textoVidas.setOrigin(0.5);
    this.textoVidas.setDepth(11);

    // Dirección inicial
    this.direccion = "abajo";
    this.animacionActual = null;

    this.sprite.setFrame(this.filas.abajo * 4);

    // Solo el jugador local necesita controles
    if (this.controlable) {
      this.teclas = scene.input.keyboard.addKeys({
        arriba: Phaser.Input.Keyboard.KeyCodes.W,
        abajo: Phaser.Input.Keyboard.KeyCodes.S,
        izquierda: Phaser.Input.Keyboard.KeyCodes.A,
        derecha: Phaser.Input.Keyboard.KeyCodes.D,

        flechaArriba: Phaser.Input.Keyboard.KeyCodes.UP,
        flechaAbajo: Phaser.Input.Keyboard.KeyCodes.DOWN,
        flechaIzquierda: Phaser.Input.Keyboard.KeyCodes.LEFT,
        flechaDerecha: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      });
    }

    // Si el jugador ya está eliminado, lo ocultamos
    if (this.eliminado) {
      this.eliminar();
    }
  }

  // Generamos los corazones según las vidas restantes
  obtenerCorazones() {
    return "❤️".repeat(this.vidas);
  }

  // Actualizamos las vidas del jugador
  actualizarVidas(vidas) {
    this.vidas = vidas;

    this.textoVidas.setText(this.obtenerCorazones());

    // Si ya no quedan vidas, eliminamos al personaje
    if (this.vidas <= 0) {
      this.eliminar();
    }
  }

  // Eliminamos visualmente al jugador y desactivamos sus controles
  eliminar() {
    this.eliminado = true;
    this.controlable = false;

    this.sprite.anims.stop();

    this.sprite.setVisible(false);
    this.indicadorColor.setVisible(false);
    this.textoNombre.setVisible(false);
    this.textoVidas.setVisible(false);
  }

  // Creamos las cuatro animaciones de movimiento
  crearAnimaciones(filas) {
    const direcciones = ["abajo", "arriba", "izquierda", "derecha"];

    direcciones.forEach((direccion) => {
      const fila = filas[direccion];

      const frames = this.scene.anims.generateFrameNumbers(this.tipo, {
        start: fila * 4,
        end: fila * 4 + 3,
      });

      const clave = `${this.tipo}-${direccion}`;

      if (!this.scene.anims.exists(clave)) {
        this.scene.anims.create({
          key: clave,
          frames: frames,
          frameRate: 5,
          repeat: -1,
        });
      }
    });
  }

  // Actualizamos la posición del nombre, corazones e indicador
  actualizarElementos() {
    this.textoNombre.setPosition(this.sprite.x, this.sprite.y - 48);
    this.textoVidas.setPosition(this.sprite.x, this.sprite.y - 70);
    this.indicadorColor.setPosition(this.sprite.x, this.sprite.y + 3);

    // Ordenamos los personajes según su posición vertical
    this.sprite.setDepth(this.sprite.y);
    this.textoNombre.setDepth(this.sprite.y + 10);
    this.textoVidas.setDepth(this.sprite.y + 11);
    this.indicadorColor.setDepth(this.sprite.y - 1);
  }

  // Reproducimos la animación de una dirección
  reproducirAnimacion(direccion, moviendose = true) {
    this.direccion = direccion;

    if (moviendose) {
      const nuevaAnimacion = `${this.tipo}-${direccion}`;

      if (this.animacionActual !== nuevaAnimacion) {
        this.sprite.anims.play(nuevaAnimacion);
        this.animacionActual = nuevaAnimacion;
      }
    } else {
      this.sprite.anims.stop();
      this.sprite.setFrame(this.filas[direccion] * 4);
      this.animacionActual = null;
    }
  }

  // Recibimos la posición y dirección de otro jugador
  actualizarRemoto(datos) {
    if (
      this.controlable ||
      this.eliminado ||
      !Number.isFinite(datos.x) ||
      !Number.isFinite(datos.y)
    ) {
      return;
    }

    this.posicionObjetivo = { x: datos.x, y: datos.y };
    this.reproducirAnimacion(datos.direccion || "abajo", datos.moviendose);
  }

  // Actualizamos el movimiento del jugador local
  update(delta, limites, colisiones) {
    if (this.eliminado) return;

    if (!this.controlable) {
      const distancia = Phaser.Math.Distance.Between(
        this.sprite.x,
        this.sprite.y,
        this.posicionObjetivo.x,
        this.posicionObjetivo.y,
      );

      if (distancia > 100) {
        this.sprite.setPosition(
          this.posicionObjetivo.x,
          this.posicionObjetivo.y,
        );
      } else {
        const factor = Math.min(delta / 50, 1);
        this.sprite.x = Phaser.Math.Linear(
          this.sprite.x,
          this.posicionObjetivo.x,
          factor,
        );
        this.sprite.y = Phaser.Math.Linear(
          this.sprite.y,
          this.posicionObjetivo.y,
          factor,
        );
      }

      this.actualizarElementos();
      return;
    }

    if (!this.teclas) return;

    const velocidad = 100;

    let movimientoX = 0;
    let movimientoY = 0;

    // Detectamos las teclas pulsadas
    if (this.teclas.izquierda.isDown || this.teclas.flechaIzquierda.isDown) {
      movimientoX -= 1;
    }

    if (this.teclas.derecha.isDown || this.teclas.flechaDerecha.isDown) {
      movimientoX += 1;
    }

    if (this.teclas.arriba.isDown || this.teclas.flechaArriba.isDown) {
      movimientoY -= 1;
    }

    if (this.teclas.abajo.isDown || this.teclas.flechaAbajo.isDown) {
      movimientoY += 1;
    }

    const seMueve = movimientoX !== 0 || movimientoY !== 0;

    if (seMueve) {
      // Normalizamos el movimiento diagonal
      const longitud = Math.sqrt(
        movimientoX * movimientoX + movimientoY * movimientoY,
      );

      movimientoX /= longitud;
      movimientoY /= longitud;

      // Calculamos el desplazamiento
      const desplazamientoX = (movimientoX * velocidad * delta) / 1000;
      const desplazamientoY = (movimientoY * velocidad * delta) / 1000;

      // Comprobamos el movimiento horizontal
      const nuevaX = Phaser.Math.Clamp(
        this.sprite.x + desplazamientoX,
        limites.izquierda,
        limites.derecha,
      );

      const zonaJugadorX = new Phaser.Geom.Rectangle(
        nuevaX - 10,
        this.sprite.y - 8,
        20,
        16,
      );

      const chocaX = colisiones.some((obstaculo) =>
        Phaser.Geom.Intersects.RectangleToRectangle(zonaJugadorX, obstaculo),
      );

      if (!chocaX) {
        this.sprite.x = nuevaX;
      }

      // Comprobamos el movimiento vertical
      const nuevaY = Phaser.Math.Clamp(
        this.sprite.y + desplazamientoY,
        limites.arriba,
        limites.abajo,
      );

      const zonaJugadorY = new Phaser.Geom.Rectangle(
        this.sprite.x - 10,
        nuevaY - 8,
        20,
        16,
      );

      const chocaY = colisiones.some((obstaculo) =>
        Phaser.Geom.Intersects.RectangleToRectangle(zonaJugadorY, obstaculo),
      );

      if (!chocaY) {
        this.sprite.y = nuevaY;
      }

      // Actualizamos la dirección
      if (Math.abs(movimientoX) > Math.abs(movimientoY)) {
        this.direccion = movimientoX > 0 ? "derecha" : "izquierda";
      } else {
        this.direccion = movimientoY > 0 ? "abajo" : "arriba";
      }

      this.reproducirAnimacion(this.direccion, true);
    } else {
      this.reproducirAnimacion(this.direccion, false);
    }

    // Actualizamos los elementos visuales
    this.actualizarElementos();
  }
}
