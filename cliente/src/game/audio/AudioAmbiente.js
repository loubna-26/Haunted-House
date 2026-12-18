const CLAVE_PREFERENCIAS = "haunted-house.audio.v1";
const PREFERENCIAS_PREDETERMINADAS = {
  general: 0.8,
  musica: 0.7,
  efectos: 0.8,
  silenciado: false,
};
const AMBIENTES = {
  exploracion: { volumen: 0.72, velocidad: 1 },
  suspense: { volumen: 0.88, velocidad: 1.04 },
  persecucion: { volumen: 1, velocidad: 1.1 },
};

function limitarVolumen(valor, predeterminado) {
  return Number.isFinite(valor)
    ? Math.max(0, Math.min(1, valor))
    : predeterminado;
}

function cargarPreferencias() {
  try {
    const guardado = localStorage.getItem(CLAVE_PREFERENCIAS);
    if (!guardado) return { ...PREFERENCIAS_PREDETERMINADAS };

    const datos = JSON.parse(guardado);
    return {
      general: limitarVolumen(
        datos.general,
        PREFERENCIAS_PREDETERMINADAS.general,
      ),
      musica: limitarVolumen(datos.musica, PREFERENCIAS_PREDETERMINADAS.musica),
      efectos: limitarVolumen(
        datos.efectos,
        PREFERENCIAS_PREDETERMINADAS.efectos,
      ),
      silenciado:
        typeof datos.silenciado === "boolean"
          ? datos.silenciado
          : PREFERENCIAS_PREDETERMINADAS.silenciado,
    };
  } catch (error) {
    console.warn("No se pudieron leer las preferencias de sonido:", error);
    return { ...PREFERENCIAS_PREDETERMINADAS };
  }
}

export default class AudioAmbiente {
  constructor(contexto) {
    this.contexto =
      contexto && typeof contexto.createOscillator === "function"
        ? contexto
        : null;
    this.pista = new Audio("/assets/audio/ambience/haunted-house.mp3");
    this.pista.loop = true;
    this.pista.preload = "auto";
    this.pista.volume = 0;
    this.ajustes = cargarPreferencias();
    this.activo = false;
    this.musicaSolicitada = false;
    this.musicaBloqueadaPorEscena = false;
    this.destruido = false;
    this.activacionEnCurso = null;
    this.reproduccionMusicaEnCurso = null;
    this.ambienteActual = "exploracion";
    this.transicionMusica = null;
    this.tokenTransicionMusica = null;
    this.ultimaReproduccion = new Map();
    this.efectosReproducidos = new Set();
    this.ruido = this.crearBufferRuido();
  }

  get disponible() {
    return Boolean(this.pista);
  }

  get preferencias() {
    return { ...this.ajustes };
  }

  async activar() {
    if (!this.disponible || this.destruido) return false;
    if (this.activacionEnCurso) return this.activacionEnCurso;

    this.activacionEnCurso = this.activarInterno();
    try {
      return await this.activacionEnCurso;
    } catch (error) {
      this.activo = false;
      throw error;
    } finally {
      this.activacionEnCurso = null;
    }
  }

  async activarInterno() {
    this.ajustes.silenciado = false;
    this.guardarPreferencias();
    this.activo = true;
    if (!this.musicaBloqueadaPorEscena) {
      this.musicaSolicitada = true;
    }

    const volumen = this.calcularVolumenMusica();
    const reproduccion =
      this.musicaSolicitada && volumen > 0
        ? this.reproducirMusica()
        : Promise.resolve();

    if (this.contexto && this.contexto.state !== "running") {
      try {
        await this.contexto.resume();
      } catch (error) {
        console.error("No se pudieron activar los efectos Web Audio:", error);
      }
    }

    try {
      await reproduccion;
    } catch (error) {
      if (
        !this.activo ||
        this.ajustes.silenciado ||
        !this.musicaSolicitada ||
        this.musicaBloqueadaPorEscena
      ) {
        this.pista.pause();
        this.aplicarVolumenMusica();
        return true;
      }
      throw error;
    }

    if (
      !this.activo ||
      this.ajustes.silenciado ||
      !this.musicaSolicitada ||
      this.musicaBloqueadaPorEscena
    ) {
      this.pista.pause();
    }
    this.aplicarVolumenMusica();
    return true;
  }

  silenciar() {
    this.ajustes.silenciado = true;
    this.activo = false;
    this.cancelarTransicionMusica();
    this.pista.pause();
    this.aplicarVolumenMusica();
    this.guardarPreferencias();
  }

  configurarVolumen(categoria, valor) {
    if (!["general", "musica", "efectos"].includes(categoria)) {
      console.error(`Categoría de sonido no válida: ${categoria}`);
      return;
    }

    if (!Number.isFinite(valor)) {
      console.error(`Volumen no válido para ${categoria}:`, valor);
      return;
    }

    this.ajustes[categoria] = limitarVolumen(valor, 0);
    this.guardarPreferencias();

    if (categoria !== "efectos") {
      this.cancelarTransicionMusica();
      this.pista.playbackRate = AMBIENTES[this.ambienteActual].velocidad;
      this.aplicarVolumenMusica();
      if (
        this.activo &&
        this.musicaSolicitada &&
        this.calcularVolumenMusica() > 0 &&
        this.pista.paused
      ) {
        this.reanudarMusica();
      }
    }
  }

  cambiarAmbiente(nombre) {
    const perfil = AMBIENTES[nombre];
    if (!perfil) {
      console.error(`Ambiente sonoro no reconocido: ${nombre}`);
      return;
    }

    if (this.ambienteActual === nombre) return;
    this.ambienteActual = nombre;

    if (!this.activo || !this.musicaSolicitada) {
      this.cancelarTransicionMusica();
      this.pista.playbackRate = perfil.velocidad;
      this.aplicarVolumenMusica();
      return;
    }

    this.cancelarTransicionMusica();
    const tokenTransicion = {};
    this.tokenTransicionMusica = tokenTransicion;
    const volumenInicial = this.pista.volume;
    const velocidadInicial = this.pista.playbackRate;
    const inicio = performance.now();
    const duracion = 1400;

    const actualizar = (ahora) => {
      if (this.tokenTransicionMusica !== tokenTransicion) return;

      const progreso = Math.min(1, (ahora - inicio) / duracion);
      const suave = progreso * progreso * (3 - 2 * progreso);
      const volumenFinal =
        this.activo && !this.ajustes.silenciado
          ? this.calcularVolumenMusica()
          : 0;

      this.pista.volume =
        volumenInicial + (volumenFinal - volumenInicial) * suave;
      this.pista.playbackRate =
        velocidadInicial + (perfil.velocidad - velocidadInicial) * suave;

      if (progreso < 1) {
        this.transicionMusica = requestAnimationFrame(actualizar);
      } else {
        this.transicionMusica = null;
        this.tokenTransicionMusica = null;
      }
    };

    this.transicionMusica = requestAnimationFrame(actualizar);
  }

  reanudarMusica() {
    if (!this.puedeReproducirMusica()) return;
    this.pista.playbackRate = AMBIENTES[this.ambienteActual].velocidad;
    this.aplicarVolumenMusica();
    this.reproducirMusica().catch((error) => {
      console.error("No se pudo reanudar la música ambiental:", error);
    });
  }

  puedeReproducirMusica() {
    return (
      this.activo &&
      this.musicaSolicitada &&
      !this.musicaBloqueadaPorEscena &&
      !this.ajustes.silenciado &&
      this.calcularVolumenMusica() > 0
    );
  }

  reproducirMusica() {
    if (!this.puedeReproducirMusica()) return Promise.resolve();
    if (!this.pista.paused) {
      this.aplicarVolumenMusica();
      return Promise.resolve();
    }
    if (this.reproduccionMusicaEnCurso) {
      return this.reproduccionMusicaEnCurso;
    }

    let reproduccion;
    reproduccion = Promise.resolve(this.pista.play())
      .then(() => {
        if (!this.puedeReproducirMusica()) {
          this.pista.pause();
        }
        this.aplicarVolumenMusica();
      })
      .catch((error) => {
        if (!this.puedeReproducirMusica()) {
          this.pista.pause();
          this.aplicarVolumenMusica();
          return;
        }
        throw error;
      })
      .finally(() => {
        if (this.reproduccionMusicaEnCurso === reproduccion) {
          this.reproduccionMusicaEnCurso = null;
        }
      });
    this.reproduccionMusicaEnCurso = reproduccion;
    return reproduccion;
  }

  detenerMusica() {
    this.musicaSolicitada = false;
    this.musicaBloqueadaPorEscena = true;
    this.cancelarTransicionMusica();
    this.pista.pause();
    this.pista.currentTime = 0;
    this.pista.volume = 0;
  }

  iniciarMusica() {
    this.musicaBloqueadaPorEscena = false;
    this.musicaSolicitada = true;
    this.reanudarMusica();
  }

  reproducirPaso() {
    this.reproducirEfecto("paso", { cooldownMs: 260 });
  }

  reproducirAvisoFantasma(id) {
    this.reproducirEfecto("susurro", { id, cooldownMs: 5000 });
  }

  reproducirEfecto(nombre, opciones = {}) {
    if (
      !this.activo ||
      this.ajustes.silenciado ||
      this.ajustes.general === 0 ||
      this.ajustes.efectos === 0 ||
      !this.contexto ||
      this.contexto.state !== "running"
    ) {
      return false;
    }

    const ahora = performance.now();
    const clave = opciones.id ? `${nombre}:${opciones.id}` : null;
    if (clave && this.efectosReproducidos.has(clave)) return false;

    const anterior = this.ultimaReproduccion.get(nombre) || 0;
    if (opciones.cooldownMs && ahora - anterior < opciones.cooldownMs) {
      return false;
    }

    if (clave) {
      this.efectosReproducidos.add(clave);
      if (this.efectosReproducidos.size > 300) {
        const primeraClave = this.efectosReproducidos.values().next().value;
        this.efectosReproducidos.delete(primeraClave);
      }
    }
    this.ultimaReproduccion.set(nombre, ahora);

    const tono = (
      inicio,
      fin,
      duracion = 0.18,
      volumen = 0.16,
      retraso = 0,
      forma = "sine",
    ) => this.programarTono(inicio, fin, duracion, volumen, retraso, forma);
    const ruido = (duracion, inicio, fin, volumen, retraso = 0) =>
      this.programarRuido(duracion, inicio, fin, volumen, retraso);
    const nota = (frecuencia, retraso = 0, duracion = 0.15, volumen = 0.1) =>
      tono(frecuencia, frecuencia * 1.015, duracion, volumen, retraso);

    switch (nombre) {
      case "ui-click":
        tono(560, 420, 0.07, 0.09);
        break;
      case "ui-hover":
        tono(720, 880, 0.045, 0.045);
        break;
      case "paso":
        ruido(0.1, 500, 170, 0.15);
        break;
      case "llave":
        nota(660, 0, 0.16, 0.13);
        nota(880, 0.1, 0.18, 0.13);
        nota(1175, 0.21, 0.24, 0.11);
        break;
      case "llaves-completas":
      case "pista-llave":
      case "pocion":
        nota(523, 0, 0.2, 0.12);
        nota(659, 0.12, 0.2, 0.12);
        nota(784, 0.24, 0.3, 0.12);
        break;
      case "puerta-abre":
        ruido(0.9, 520, 80, 0.2);
        tono(110, 75, 0.85, 0.18, 0, "triangle");
        nota(440, 0.3, 0.35, 0.08);
        break;
      case "puerta-cierra":
        ruido(0.42, 320, 70, 0.22);
        tono(100, 54, 0.38, 0.17, 0, "triangle");
        break;
      case "fantasma-aparece":
        ruido(0.72, 1100, 120, 0.24);
        tono(190, 62, 0.8, 0.19, 0, "triangle");
        break;
      case "susurro":
        ruido(0.42, 1300, 260, 0.16);
        break;
      case "fantasma-risa":
        tono(330, 470, 0.12, 0.1, 0, "triangle");
        tono(390, 520, 0.13, 0.1, 0.18, "triangle");
        tono(300, 410, 0.2, 0.1, 0.38, "triangle");
        break;
      case "fantasma-movimiento":
        ruido(0.22, 700, 300, 0.12);
        break;
      case "ataque":
        ruido(0.28, 950, 85, 0.26);
        tono(220, 58, 0.3, 0.2, 0, "triangle");
        break;
      case "latido":
        tono(72, 48, 0.14, 0.2, 0, "triangle");
        tono(64, 42, 0.17, 0.18, 0.28, "triangle");
        break;
      case "daño":
        tono(210, 78, 0.3, 0.2, 0, "triangle");
        ruido(0.2, 450, 120, 0.12);
        break;
      case "eliminacion":
        tono(180, 48, 1.1, 0.2, 0, "triangle");
        ruido(0.75, 300, 65, 0.15);
        break;
      case "recompensa":
      case "escapada":
        nota(440, 0, 0.2, 0.1);
        nota(660, 0.14, 0.22, 0.11);
        nota(880, 0.3, 0.35, 0.12);
        break;
      case "objeto":
        nota(520, 0, 0.13, 0.09);
        nota(780, 0.1, 0.2, 0.1);
        break;
      case "humo":
        ruido(0.5, 800, 130, 0.2);
        break;
      case "apagón":
        ruido(0.65, 520, 65, 0.18);
        tono(140, 50, 0.6, 0.1, 0, "triangle");
        break;
      case "niebla":
        ruido(0.95, 1600, 280, 0.16);
        break;
      case "jugador-entra":
        nota(440, 0, 0.15, 0.1);
        nota(659, 0.12, 0.21, 0.1);
        break;
      case "jugador-sale":
        tono(460, 250, 0.24, 0.1);
        break;
      case "victoria":
        nota(523, 0, 0.25, 0.13);
        nota(659, 0.17, 0.25, 0.13);
        nota(784, 0.34, 0.25, 0.13);
        nota(1047, 0.51, 0.65, 0.14);
        break;
      case "derrota":
        tono(392, 196, 0.7, 0.17, 0, "triangle");
        tono(196, 73, 1.1, 0.17, 0.55, "triangle");
        break;
      case "fantasma-desaparece":
        ruido(0.55, 850, 130, 0.2);
        break;
      default:
        console.error(`Efecto de sonido no reconocido: ${nombre}`);
        return false;
    }

    return true;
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

  programarTono(
    frecuenciaInicio,
    frecuenciaFin,
    duracion,
    volumenMaximo,
    retraso = 0,
    forma = "sine",
  ) {
    const contexto = this.contexto;
    const ahora = contexto.currentTime + retraso;
    const oscilador = contexto.createOscillator();
    const ganancia = contexto.createGain();
    const volumen = volumenMaximo * this.ajustes.general * this.ajustes.efectos;

    oscilador.type = forma;
    oscilador.frequency.setValueAtTime(frecuenciaInicio, ahora);
    oscilador.frequency.exponentialRampToValueAtTime(
      Math.max(1, frecuenciaFin),
      ahora + duracion,
    );
    ganancia.gain.setValueAtTime(0.0001, ahora);
    ganancia.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, volumen),
      ahora + Math.min(0.025, duracion / 4),
    );
    ganancia.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);
    oscilador.connect(ganancia);
    ganancia.connect(contexto.destination);
    oscilador.onended = () => {
      oscilador.disconnect();
      ganancia.disconnect();
    };
    oscilador.start(ahora);
    oscilador.stop(ahora + duracion);
  }

  programarRuido(
    duracion,
    frecuenciaInicio,
    frecuenciaFin,
    volumenMaximo,
    retraso = 0,
  ) {
    if (!this.ruido || !this.contexto) return;

    const contexto = this.contexto;
    const ahora = contexto.currentTime + retraso;
    const fuente = contexto.createBufferSource();
    const filtro = contexto.createBiquadFilter();
    const ganancia = contexto.createGain();
    const volumen = volumenMaximo * this.ajustes.general * this.ajustes.efectos;

    fuente.buffer = this.ruido;
    fuente.loop = true;
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(frecuenciaInicio, ahora);
    filtro.frequency.exponentialRampToValueAtTime(
      Math.max(1, frecuenciaFin),
      ahora + duracion,
    );
    ganancia.gain.setValueAtTime(0.0001, ahora);
    ganancia.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, volumen),
      ahora + Math.min(0.025, duracion / 4),
    );
    ganancia.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);

    fuente.connect(filtro);
    filtro.connect(ganancia);
    ganancia.connect(contexto.destination);
    fuente.onended = () => {
      fuente.disconnect();
      filtro.disconnect();
      ganancia.disconnect();
    };
    fuente.start(ahora);
    fuente.stop(ahora + duracion);
  }

  calcularVolumenMusica() {
    return Math.max(
      0,
      Math.min(
        1,
        this.ajustes.general *
          this.ajustes.musica *
          AMBIENTES[this.ambienteActual].volumen,
      ),
    );
  }

  aplicarVolumenMusica() {
    this.pista.volume =
      this.puedeReproducirMusica() ? this.calcularVolumenMusica() : 0;
  }

  cancelarTransicionMusica() {
    if (this.transicionMusica !== null) {
      cancelAnimationFrame(this.transicionMusica);
      this.transicionMusica = null;
    }
    this.tokenTransicionMusica = null;
  }

  guardarPreferencias() {
    try {
      localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(this.ajustes));
    } catch (error) {
      console.warn("No se pudieron guardar las preferencias de sonido:", error);
    }
  }

  destruir() {
    this.destruido = true;
    this.silenciar();
    this.cancelarTransicionMusica();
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
