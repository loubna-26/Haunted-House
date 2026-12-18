import { obtenerAudioAmbiente } from "./AudioAmbiente.js";

let controlCompartido = null;

export default function crearControlSonidoGlobal(contexto) {
  if (controlCompartido) return controlCompartido;

  const audio = obtenerAudioAmbiente(contexto);
  const boton = document.createElement("button");
  boton.id = "control-sonido-juego";
  boton.type = "button";
  boton.setAttribute("aria-label", "Activar sonido");
  boton.title = "Activar sonido";
  boton.textContent = "🔇";

  const actualizar = () => {
    const silenciado = !audio.activo;
    boton.textContent = silenciado ? "🔇" : "🔊";
    boton.setAttribute(
      "aria-label",
      silenciado ? "Activar sonido" : "Silenciar sonido",
    );
    boton.title = silenciado ? "Activar sonido" : "Silenciar sonido";
  };

  boton.addEventListener("click", async () => {
    if (audio.activo) {
      audio.silenciar();
      actualizar();
      return;
    }

    boton.disabled = true;
    try {
      const activado = await audio.activar();
      if (!activado) {
        console.error("El navegador no ha permitido activar el sonido.");
      }
    } catch (error) {
      console.error("No se pudo activar el sonido del juego:", error);
    } finally {
      boton.disabled = false;
      actualizar();
    }
  });

  document.getElementById("game").appendChild(boton);
  controlCompartido = { audio, boton, actualizar };

  return controlCompartido;
}
