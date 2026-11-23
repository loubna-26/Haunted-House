// Importamos Phaser para poder utilizar su motor 2D
import Phaser from 'phaser';

// Configuración inicial del videojuego
const config = {
    type: Phaser.AUTO,

    // Dimensiones de nuestro juego
    width: 800,
    height: 600,

    // Elemento HTML donde aparecerá el juego
    parent: 'game',

    // Color de fondo
    backgroundColor: '#211b35',

    // Escena principal
    scene: {
        create: create
    }
};

// Función que se ejecuta cuando comienza la escena
function create() {

    // Añadimos un título en el centro de la pantalla
    this.add.text(400, 250, 'HAUNTED HOUSE', {
        fontSize: '48px',
        color: '#ffffff',
        fontStyle: 'bold'
    }).setOrigin(0.5);

    // Añadimos un mensaje debajo del título
    this.add.text(400, 320, 'La aventura está a punto de comenzar...', {
        fontSize: '20px',
        color: '#d6c9ef'
    }).setOrigin(0.5);
}

// Iniciamos el videojuego con la configuración anterior
const game = new Phaser.Game(config);