import Phaser from "phaser";

export default class Ghost {
  constructor(scene, x, y, ruta) {
    this.scene = scene;

    // Velocidad de movimiento del fantasma
    this.velocidad = 65;

    // Guardamos los puntos que debe recorrer
    this.ruta = ruta;

    // Índice del siguiente punto de la ruta
    this.puntoActual = 1;

    // Creamos el sprite del fantasma
    this.sprite = scene.add.sprite(x, y, "ghost");

    // Ajustamos el tamaño
    this.sprite.setScale(0.08);

    // Centramos el punto de referencia
    this.sprite.setOrigin(0.5, 0.5);

    // Mostramos el fantasma por encima del mapa
    this.sprite.setDepth(6);

    // ======================================
    // ANIMACIÓN DEL FANTASMA
    // ======================================

    if (!scene.anims.exists("ghost-float")) {
      scene.anims.create({
        key: "ghost-float",

        frames: scene.anims.generateFrameNumbers("ghost", {
          start: 0,
          end: 3,
        }),

        frameRate: 6,
        repeat: -1,
      });
    }

    // Reproducimos la animación
    this.sprite.anims.play("ghost-float");
  }

  // ======================================
  // ACTUALIZAR EL MOVIMIENTO
  // ======================================

  update(delta) {
    // Obtenemos el siguiente punto de la ruta
    const destino = this.ruta[this.puntoActual];

    // Calculamos la distancia hasta el destino
    const distancia = Phaser.Math.Distance.Between(
      this.sprite.x,
      this.sprite.y,
      destino.x,
      destino.y,
    );

    // Si hemos llegado al punto, pasamos al siguiente
    if (distancia < 5) {
      this.puntoActual++;

      // Si llegamos al final, empezamos de nuevo
      if (this.puntoActual >= this.ruta.length) {
        this.puntoActual = 0;
      }

      return;
    }

    // Calculamos la dirección hacia el destino
    const angulo = Phaser.Math.Angle.Between(
      this.sprite.x,
      this.sprite.y,
      destino.x,
      destino.y,
    );

    // Calculamos el desplazamiento según el tiempo
    const desplazamiento = Math.min((this.velocidad * delta) / 1000, distancia);

    // Movemos el fantasma hacia el siguiente punto
    this.sprite.x += Math.cos(angulo) * desplazamiento;
    this.sprite.y += Math.sin(angulo) * desplazamiento;
  }

  // ======================================
  // ELIMINAR EL FANTASMA
  // ======================================

  destruir() {
    this.sprite.destroy();
  }
}
