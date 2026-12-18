const CLAVE_ESTADO = "hauntedHouseScene";
const ESCENAS_BLOQUEADAS = new Set(["SalaEsperaScene", "MansionScene"]);

let controlador = null;
let siguienteId = 0;

function estaBloqueada(escena) {
  return ESCENAS_BLOQUEADAS.has(escena);
}

function estadoActual() {
  const estado = window.history.state;
  return estado && typeof estado === "object" ? estado : {};
}

function guardarRuta(ruta, metodo) {
  window.history[metodo](
    { ...estadoActual(), [CLAVE_ESTADO]: ruta },
    "",
    window.location.href,
  );
}

function capturarDatosEscena(escena, datosPrevios) {
  if (typeof escena?.obtenerEstadoNavegacion !== "function") {
    return datosPrevios || {};
  }

  return {
    ...(datosPrevios || {}),
    ...escena.obtenerEstadoNavegacion(),
  };
}

function guardarEstadoActual(escena, persistirEnHistorial) {
  if (!controlador?.rutaActual) return;

  const ruta = controlador.rutaActual;
  const datos = capturarDatosEscena(
    escena,
    controlador.datosPorRuta.get(ruta.id) || ruta.datos,
  );
  const rutaActualizada = { ...ruta, datos };

  controlador.rutaActual = rutaActualizada;
  controlador.datosPorRuta.set(ruta.id, datos);

  if (
    persistirEnHistorial &&
    window.history.state?.[CLAVE_ESTADO]?.id === ruta.id
  ) {
    guardarRuta(rutaActualizada, "replaceState");
  }
}

function crearRuta(escena, datos, posicion, escenaAnterior) {
  return {
    id: `${Date.now()}-${siguienteId++}`,
    escena,
    datos: datos || {},
    posicion,
    escenaAnterior,
  };
}

function revertirMovimientoHistorial(rutaDestino) {
  const rutaActual = controlador?.rutaActual;
  if (!rutaActual) return;

  let pasos = 1;
  if (Number.isFinite(rutaDestino?.posicion)) {
    pasos = rutaActual.posicion - rutaDestino.posicion;
    if (pasos === 0) pasos = 1;
  }

  controlador.revirtiendo = true;
  window.history.go(pasos);
  window.setTimeout(() => {
    if (controlador) controlador.revirtiendo = false;
  }, 500);
}

function manejarPopstate(evento) {
  if (!controlador) return;
  if (controlador.revirtiendo) {
    controlador.revirtiendo = false;
    return;
  }

  const rutaDestino = evento.state?.[CLAVE_ESTADO] || null;
  const rutaActual = controlador.rutaActual;
  if (rutaDestino?.id === rutaActual?.id) return;

  if (
    estaBloqueada(rutaActual?.escena) ||
    estaBloqueada(rutaDestino?.escena)
  ) {
    revertirMovimientoHistorial(rutaDestino);
    return;
  }

  const escenaActual = controlador.game.scene.getScene(rutaActual?.escena);
  guardarEstadoActual(escenaActual, false);

  if (!rutaDestino) return;

  const datos =
    controlador.datosPorRuta.get(rutaDestino.id) || rutaDestino.datos || {};
  const rutaRestaurada = { ...rutaDestino, datos };
  controlador.datosPorRuta.set(rutaDestino.id, datos);
  controlador.rutaActual = rutaRestaurada;
  escenaActual.scene.start(rutaRestaurada.escena, datos);
}

export function configurarNavegacionNavegador(game, escenaInicial) {
  if (controlador) {
    window.removeEventListener("popstate", controlador.manejarPopstate);
  }

  const rutaInicial = crearRuta(escenaInicial, {}, 0, null);
  controlador = {
    game,
    rutaActual: rutaInicial,
    datosPorRuta: new Map([[rutaInicial.id, rutaInicial.datos]]),
    revirtiendo: false,
    manejarPopstate,
  };

  guardarRuta(rutaInicial, "replaceState");
  window.addEventListener("popstate", manejarPopstate);
}

export function navegarEscena(escenaActual, escenaDestino, datos = {}) {
  if (!controlador) return escenaActual.scene.start(escenaDestino, datos);

  const rutaActual = controlador.rutaActual;
  guardarEstadoActual(escenaActual, true);

  const reemplazar = estaBloqueada(rutaActual?.escena);
  const posicion = rutaActual
    ? rutaActual.posicion + (reemplazar ? 0 : 1)
    : 0;
  const escenaAnterior = reemplazar
    ? rutaActual.escenaAnterior
    : rutaActual.escena;
  const rutaDestino = crearRuta(
    escenaDestino,
    datos,
    posicion,
    escenaAnterior,
  );

  controlador.rutaActual = rutaDestino;
  controlador.datosPorRuta.set(rutaDestino.id, rutaDestino.datos);
  guardarRuta(rutaDestino, reemplazar ? "replaceState" : "pushState");

  return escenaActual.scene.start(escenaDestino, datos);
}

export function volverEscena(escenaActual, escenaDestino, datos = {}) {
  const rutaActual = controlador?.rutaActual;

  if (
    rutaActual?.escena === escenaActual.sys.settings.key &&
    rutaActual.escenaAnterior === escenaDestino &&
    !estaBloqueada(rutaActual.escena)
  ) {
    guardarEstadoActual(escenaActual, true);
    window.history.back();
    return escenaActual.scene;
  }

  return navegarEscena(escenaActual, escenaDestino, datos);
}
