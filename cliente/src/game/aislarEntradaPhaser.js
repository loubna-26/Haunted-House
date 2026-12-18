const EVENTOS_ENTRADA = [
  "mousedown",
  "mouseup",
  "pointerdown",
  "pointerup",
  "touchstart",
  "touchend",
  "touchcancel",
];

export default function aislarEntradaPhaser(elemento) {
  const detenerPropagacion = (evento) => evento.stopPropagation();

  EVENTOS_ENTRADA.forEach((tipoEvento) => {
    elemento.addEventListener(tipoEvento, detenerPropagacion);
  });

  return () => {
    EVENTOS_ENTRADA.forEach((tipoEvento) => {
      elemento.removeEventListener(tipoEvento, detenerPropagacion);
    });
  };
}
