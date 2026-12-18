export default class AudioAmbiente {
  constructor(contexto) {
    this.contexto =
      contexto && typeof contexto.createOscillator === "function"
        ? contexto
        : null;
    this.pista = new Audio("/assets/audio/ambience/haunted-house-loop.wav");
    this.pista.loop = true;
    this.pista.preload = "auto";
    this.pista.volume = 0.62;
    this.activo = false;
    this.destruido = false;
    this.activacionEnCurso = null;
    this.ruido = this.crearBufferRuido();
  }

  get disponible() {
    return Boolean(this.pista);
  }

  async activar() {
    if (!this.disponible || this.destruido) return false;

    if (this.activacionEnCurso) return this.activacionEnCurso;

    const activacion = this.activarInterno();
    this.activacionEnCurso = activacion;
    try {
      return await activacion;
    } finally {
      this.activacionEnCurso = null;
    }
  }

  async activarInterno() {
    if (this.destruido) return false;

    const reproduccion = this.pista.play();
    if (this.contexto && this.contexto.state !== "running") {
      try {
        await this.contexto.resume();
      } catch (error) {
        console.error("No se pudieron activar los efectos Web Audio:", error);
      }
    }

    await reproduccion;
    if (this.destruido) {
      this.pista.pause();
      return false;
    }

    this.activo = true;
    return true;
  }

  silenciar() {
    this.activo = false;
    this.pista.pause();
  }

  crearBufferRuido() {
    if (!this.contexto) return null;

    const longitud = Math.floor(this.contexto.sampleRate * 0.4);
    const buffer = this.contexto.createBuffer(
      1,
      longitud,
      this.contexto.sampleRate,
    );
    const datos = buffer.getChannelData(0);

    for (let indice = 0; indice < datos.length; indice++) {
      datos[indice] = (Math.random() * 2 - 1) * 0.45;
    }

    return buffer;
  }

  reproducirPaso() {
    this.reproducirRuido(0.085, 620, 280, 0.035);
  }

  reproducirAvisoFantasma() {
    this.reproducirRuido(0.32, 520, 145, 0.045);
  }

  reproducirRuido(duracion, frecuenciaInicio, frecuenciaFin, volumenMaximo) {
    if (
      !this.activo ||
      !this.contexto ||
      this.contexto.state !== "running" ||
      !this.ruido
    ) {
      return;
    }

    const ahora = this.contexto.currentTime;
    const fuente = this.contexto.createBufferSource();
    const filtro = this.contexto.createBiquadFilter();
    const ganancia = this.contexto.createGain();
    fuente.buffer = this.ruido;
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(frecuenciaInicio, ahora);
    filtro.frequency.exponentialRampToValueAtTime(
      frecuenciaFin,
      ahora + duracion,
    );
    ganancia.gain.setValueAtTime(0.0001, ahora);
    ganancia.gain.exponentialRampToValueAtTime(
      volumenMaximo,
      ahora + Math.min(0.018, duracion / 3),
    );
    ganancia.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);

    fuente.connect(filtro);
    filtro.connect(ganancia);
    ganancia.connect(this.contexto.destination);
    fuente.onended = () => {
      fuente.disconnect();
      filtro.disconnect();
      ganancia.disconnect();
    };
    fuente.start(ahora);
    fuente.stop(ahora + duracion);
  }

  destruir() {
    this.destruido = true;
    this.silenciar();
    this.pista.removeAttribute("src");
    this.pista.load();
  }
}

let audioAmbienteCompartido = null;

export function obtenerAudioAmbiente(contexto) {
  if (
    !audioAmbienteCompartido ||
    audioAmbienteCompartido.destruido ||
    (!audioAmbienteCompartido.disponible && contexto)
  ) {
    audioAmbienteCompartido = new AudioAmbiente(contexto);
  }

  return audioAmbienteCompartido;
}
