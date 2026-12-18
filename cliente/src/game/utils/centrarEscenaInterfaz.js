const ANCHO_BASE = 800;
const ALTO_BASE = 600;

export default function centrarEscenaInterfaz(escena) {
  const camara = escena.cameras.main;

  const adaptar = () => {
    const zoom = Math.min(
      1,
      escena.scale.width / ANCHO_BASE,
      escena.scale.height / ALTO_BASE,
    );

    camara.setZoom(zoom);
    camara.centerOn(ANCHO_BASE / 2, ALTO_BASE / 2);
  };

  adaptar();
  escena.scale.on("resize", adaptar);
  escena.events.once("shutdown", () => {
    escena.scale.off("resize", adaptar);
  });
}
