// Importamos Socket.IO Client para conectar el juego con el servidor
import { io } from "socket.io-client";

// Dirección del servidor según el entorno
const URL_SERVIDOR = import.meta.env.PROD
  ? "https://haunted-house-eg9d.onrender.com"
  : "http://localhost:3000";

// Creamos la conexión con nuestro servidor
export const socket = io(URL_SERVIDOR, {
  autoConnect: true,
  transports: ["websocket", "polling"],
});

// Detectamos cuando la conexión se establece correctamente
socket.on("connect", () => {
  console.log("Conectado al servidor:", socket.id);
  console.log("Estado de conexión:", socket.connected);
});

// Detectamos si se pierde la conexión
socket.on("disconnect", () => {
  console.log("Desconectado del servidor");
});

// Detectamos posibles errores de conexión
socket.on("connect_error", (error) => {
  console.error("Error de conexión:", error.message);
});
