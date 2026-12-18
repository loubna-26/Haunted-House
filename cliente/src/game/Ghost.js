import Phaser from "phaser";

export default class Ghost {
  constructor(scene, x, y, ruta) {
    this.scene = scene;

    // Velocidad de movimiento del fantasma
    this.velocidad = 65;

    // Guardamos la ruta de movimiento
    this.ruta = ruta;
    this.puntoActual = 1;

    // Nombre de la nueva textura
    this.textura = "ghost-direcciones";

    // Creamos el sprite del fantasma
    this.sprite = scene.add.sprite(x, y, this.textura);

    // Ajustamos el tamaño
    this.sprite.setScale(0.25);

    // Centramos el punto de referencia
    this.sprite.setOrigin(0.5, 0.5);

    // Mostramos el fantasma por encima del mapa
    this.sprite.setDepth(6);

    // Guardamos la dirección y animación actuales
    this.direccion = "abajo";
    this.animacionActual = null;

    // Comprobamos que la ruta tenga suficientes puntos
    if (!this.ruta || this.ruta.length < 2) {
      console.error("La ruta del fantasma no es válida.");
      return;
    }

    // Creamos las animaciones
    this.crearAnimaciones();

    // Reproducimos la animación inicial
    this.cambiarAnimacion("abajo");
  }

  // ======================================
  // CREAR LAS ANIMACIONES
  // ======================================

  crearAnimaciones() {
    // Cada fila representa una dirección
    const direcciones = {
      abajo: 0,
      izquierda: 4,
      derecha: 8,
      arriba: 12,
    };

    Object.entries(direcciones).forEach(([direccion, inicio]) => {
      const clave = `ghost-${direccion}`;

      // Creamos la animación solamente si no existe
      if (!this.scene.anims.exists(clave)) {
        this.scene.anims.create({
          key: clave,
          frames: this.scene.anims.generateFrameNumbers(this.textura, {
            start: inicio,
            end: inicio + 3,
          }),
          frameRate: 6,
          repeat: -1,
        });
      }
    });
  }

  // ======================================
  // CAMBIAR LA ANIMACIÓN
  // ======================================

  cambiarAnimacion(direccion) {
    const nuevaAnimacion = `ghost-${direccion}`;

    // Evitamos reiniciar la misma animación continuamente
    if (this.animacionActual !== nuevaAnimacion) {
      this.sprite.anims.play(nuevaAnimacion);

      this.animacionActual = nuevaAnimacion;
      this.direccion = direccion;
    }
  }

  actualizarRemoto(datos) {
    if (!Number.isFinite(datos?.x) || !Number.isFinite(datos?.y)) return;

    this.sprite.setPosition(datos.x, datos.y);

    const direccionesValidas = ["abajo", "izquierda", "derecha", "arriba"];
    const direccion = direccionesValidas.includes(datos.direccion)
      ? datos.direccion
      : this.direccion;

    if (datos.moviendose) {
      this.cambiarAnimacion(direccion);
      return;
    }

    this.sprite.anims.stop();
    const inicioFrame = {
      abajo: 0,
      izquierda: 4,
      derecha: 8,
      arriba: 12,
    }[direccion];
    this.sprite.setFrame(inicioFrame);
    this.direccion = direccion;
    this.animacionActual = null;
  }

  // ======================================
  // ACTUALIZAR EL MOVIMIENTO
  // ======================================

  update(delta) {
    // Si la ruta no es válida, no movemos el fantasma
    if (!this.ruta || this.ruta.length < 2) {
      return;
    }

    // Obtenemos el siguiente punto
    const destino = this.ruta[this.puntoActual];

    // Calculamos la distancia hasta el destino
    const distancia = Phaser.Math.Distance.Between(
      this.sprite.x,
      this.sprite.y,
      destino.x,
      destino.y,
    );

    // Si llegamos al punto, pasamos al siguiente
    if (distancia < 5) {
      this.puntoActual++;

      // Si llegamos al final, repetimos la ruta
      if (this.puntoActual >= this.ruta.length) {
        this.puntoActual = 0;
      }

      return;
    }

    // Calculamos el ángulo hacia el destino
    const angulo = Phaser.Math.Angle.Between(
      this.sprite.x,
      this.sprite.y,
      destino.x,
      destino.y,
    );

    // Calculamos el desplazamiento según el tiempo
    const desplazamiento = Math.min((this.velocidad * delta) / 1000, distancia);

    // Calculamos el movimiento horizontal y vertical
    const movimientoX = Math.cos(angulo) * desplazamiento;
    const movimientoY = Math.sin(angulo) * desplazamiento;

    // Movemos el fantasma
    this.sprite.x += movimientoX;
    this.sprite.y += movimientoY;

    // Detectamos la dirección predominante
    if (Math.abs(movimientoX) > Math.abs(movimientoY)) {
      this.cambiarAnimacion(movimientoX > 0 ? "derecha" : "izquierda");
    } else {
      this.cambiarAnimacion(movimientoY > 0 ? "abajo" : "arriba");
    }
  }

  // ======================================
  // ELIMINAR EL FANTASMA
  // ======================================

  destruir() {
    this.sprite.destroy();
  }
}
