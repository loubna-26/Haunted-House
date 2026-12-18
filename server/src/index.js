// Importamos las herramientas necesarias
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

// Importamos la configuración de los eventos multijugador
const configurarSockets = require("./sockets/gameSocket");

// Creamos la aplicación Express
const app = express();

// Creamos el servidor HTTP
const servidor = http.createServer(app);

// Configuramos Socket.IO para permitir conexiones desde nuestro cliente
const io = new Server(servidor, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Permitimos recibir peticiones JSON
app.use(cors());
app.use(express.json());

// Ruta principal para comprobar que el servidor funciona
app.get("/", (req, res) => {
  res.send("¡Servidor de Haunted House funcionando!");
});

// Activamos los eventos de Socket.IO
configurarSockets(io);

// Utilizamos el puerto proporcionado por Render.
// Si ejecutamos el proyecto localmente, utilizamos el puerto 3000.
const PUERTO = process.env.PORT || 3000;

// Escuchamos en todas las interfaces de red para permitir conexiones externas.
servidor.listen(PUERTO, "0.0.0.0", () => {
  console.log(`Servidor de Haunted House iniciado en el puerto ${PUERTO}`);
});
