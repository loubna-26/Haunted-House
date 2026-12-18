import { obtenerAudioAmbiente } from "./AudioAmbiente.js";

let controlCompartido = null;

function crearControlVolumen(audio, categoria, texto) {
  const contenedor = document.createElement("label");
  contenedor.className = "control-sonido-volumen";

  const encabezado = document.createElement("span");
  encabezado.textContent = texto;

  const valor = document.createElement("output");
  const rango = document.createElement("input");
  rango.type = "range";
  rango.min = "0";
  rango.max = "1";
  rango.step = "0.01";
  rango.value = String(audio.preferencias[categoria]);
  valor.value = `${Math.round(Number(rango.value) * 100)}%`;

  rango.addEventListener("input", () => {
    const volumen = Number(rango.value);
    audio.configurarVolumen(categoria, volumen);
    valor.value = `${Math.round(volumen * 100)}%`;
  });

  contenedor.append(encabezado, rango, valor);
  return contenedor;
}

export default function crearControlSonidoGlobal(contexto) {
  if (controlCompartido) return controlCompartido;

  const audio = obtenerAudioAmbiente(contexto);
  const boton = document.createElement("button");
  boton.id = "control-sonido-juego";
  boton.type = "button";
  boton.setAttribute("aria-label", "Activar sonido");
  boton.title = "Activar o silenciar el sonido";

  const botonAjustes = document.createElement("button");
  botonAjustes.id = "control-sonido-ajustes";
  botonAjustes.type = "button";
  botonAjustes.setAttribute("aria-label", "Ajustes de sonido");
  botonAjustes.title = "Ajustes de sonido";
  botonAjustes.textContent = "⚙";

  const panel = document.createElement("section");
  panel.id = "control-sonido-panel";
  panel.setAttribute("aria-label", "Ajustes de sonido");
  panel.hidden = true;

  const titulo = document.createElement("h2");
  titulo.textContent = "SONIDO";
  panel.append(
    titulo,
    crearControlVolumen(audio, "general", "Volumen general"),
    crearControlVolumen(audio, "musica", "Música"),
    crearControlVolumen(audio, "efectos", "Efectos"),
  );

  const cerrar = document.createElement("button");
  cerrar.type = "button";
  cerrar.textContent = "Cerrar";
  cerrar.addEventListener("click", () => {
    panel.hidden = true;
    botonAjustes.setAttribute("aria-expanded", "false");
  });
  panel.appendChild(cerrar);

  const actualizar = () => {
    const silenciado = !audio.activo;
    boton.textContent = silenciado ? "🔇" : "🔊";
    boton.setAttribute(
      "aria-label",
      silenciado ? "Activar sonido" : "Silenciar sonido",
    );
    boton.setAttribute("aria-pressed", String(!silenciado));
  };
  actualizar();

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

  botonAjustes.setAttribute("aria-expanded", "false");
  botonAjustes.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    botonAjustes.setAttribute("aria-expanded", String(!panel.hidden));
  });

  const juego = document.getElementById("game");
  juego.append(boton, botonAjustes, panel);

  const reproducirClickHTML = (evento) => {
    if (!(evento.target instanceof Element)) return;
    const botonHTML = evento.target.closest("button");
    if (!botonHTML || !juego.contains(botonHTML)) return;
    if (botonHTML === boton || botonHTML === botonAjustes) return;
    audio.reproducirEfecto("ui-click", { cooldownMs: 80 });
  };

  const reproducirHoverHTML = (evento) => {
    if (!(evento.target instanceof Element)) return;
    const botonHTML = evento.target.closest("button");
    if (!botonHTML || !juego.contains(botonHTML)) return;
    if (botonHTML === boton || botonHTML === botonAjustes) return;
    if (botonHTML.contains(evento.relatedTarget)) return;
    audio.reproducirEfecto("ui-hover", { cooldownMs: 100 });
  };

  document.addEventListener("click", reproducirClickHTML, true);
  document.addEventListener("pointerover", reproducirHoverHTML, true);

  controlCompartido = { audio, boton, actualizar };
  return controlCompartido;
}

export function conectarSonidosInterfaz(escena) {
  const audio = obtenerAudioAmbiente(escena.sound?.context);
  const click = () => audio.reproducirEfecto("ui-click", { cooldownMs: 80 });
  const hover = () => audio.reproducirEfecto("ui-hover", { cooldownMs: 100 });

  escena.input.on("gameobjectdown", click);
  escena.input.on("gameobjectover", hover);
  escena.events.once("shutdown", () => {
    escena.input.off("gameobjectdown", click);
    escena.input.off("gameobjectover", hover);
  });
}
