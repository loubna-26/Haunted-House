import Phaser from "phaser";

export default class Player {
  constructor(scene, x, y, tipo) {
    this.scene = scene;
    this.tipo = tipo;

    // Definimos las filas de animación según el personaje
    const filas =
      tipo === "chico"
        ? { abajo: 0, izquierda: 1, derecha: 2, arriba: 3 }
        : { abajo: 0, arriba: 1, izquierda: 2, derecha: 3 };

    this.filas = filas;

    // Creamos las animaciones del personaje
    this.crearAnimaciones(filas);

    // Creamos el sprite del jugador
    this.sprite = scene.add.sprite(x, y, tipo);

    // Reducimos el tamaño del personaje
    this.sprite.setScale(0.25);

    // Colocamos el punto de referencia cerca de los pies
    this.sprite.setOrigin(0.5, 0.85);

    // Evitamos efectos de mezcla entre fotogramas
    this.sprite.setBlendMode(Phaser.BlendModes.NORMAL);

    // Colocamos al personaje por encima del mapa
    this.sprite.setDepth(5);

    // Dirección inicial
    this.direccion = "abajo";

    // Guardamos la animación actual
    this.animacionActual = null;

    // Mostramos el primer fotograma de la dirección inicial
    this.sprite.setFrame(this.filas.abajo * 4);

    // Creamos los controles del teclado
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

  // Creamos las cuatro animaciones de movimiento
  crearAnimaciones(filas) {
    const direcciones = ["abajo", "arriba", "izquierda", "derecha"];

    direcciones.forEach((direccion) => {
      const fila = filas[direccion];

      // Cada fila tiene cuatro imágenes
      const frames = this.scene.anims.generateFrameNumbers(this.tipo, {
        start: fila * 4,
        end: fila * 4 + 3,
      });

      const clave = `${this.tipo}-${direccion}`;

      // Evitamos crear dos veces la misma animación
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

  // Actualizamos el movimiento y comprobamos las colisiones
  update(delta, limites, colisiones) {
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

      // Calculamos la distancia que recorrerá el personaje
      const desplazamientoX = (movimientoX * velocidad * delta) / 1000;
      const desplazamientoY = (movimientoY * velocidad * delta) / 1000;

      // Comprobamos primero el movimiento horizontal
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

      // Si no hay obstáculos, permitimos el movimiento horizontal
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

      // Si no hay obstáculos, permitimos el movimiento vertical
      if (!chocaY) {
        this.sprite.y = nuevaY;
      }

      // Actualizamos la dirección del personaje
      if (Math.abs(movimientoX) > Math.abs(movimientoY)) {
        this.direccion = movimientoX > 0 ? "derecha" : "izquierda";
      } else {
        this.direccion = movimientoY > 0 ? "abajo" : "arriba";
      }

      // Reproducimos la animación correspondiente
      const nuevaAnimacion = `${this.tipo}-${this.direccion}`;

      if (this.animacionActual !== nuevaAnimacion) {
        this.sprite.anims.play(nuevaAnimacion);
        this.animacionActual = nuevaAnimacion;
      }
    } else {
      // Detenemos la animación cuando el jugador está quieto
      this.sprite.anims.stop();

      this.sprite.setFrame(this.filas[this.direccion] * 4);

      this.animacionActual = null;
    }
  }
}
