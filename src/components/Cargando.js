/** Esqueleto de una pantalla del panel: ocupa el mismo lugar que el contenido real, así nada salta cuando llega. */
export function Cargando() {
  return (
    <div role="status" aria-label="Cargando">
      <span className="sr-only">Cargando…</span>
      <div className="mb-6 space-y-2.5" aria-hidden="true">
        <div className="esqueleto h-8 w-44 sm:w-56" />
        <div className="esqueleto h-4 w-56 sm:w-72" />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="esqueleto h-24 !rounded-2xl" style={{ animationDelay: `${i * 90}ms` }} />)}
      </div>
      <div className="esqueleto h-72 !rounded-2xl" aria-hidden="true" />
    </div>
  );
}

/** Para páginas sin menú (reserva del cliente, ingreso): el rayo de la marca latiendo, centrado. */
export function CargandoPantalla() {
  return (
    <div role="status" aria-label="Cargando" className="grid min-h-[70vh] place-items-center">
      <span className="sr-only">Cargando…</span>
      <div className="flex flex-col items-center gap-5" aria-hidden="true">
        <img src="/icono-192.png" alt="" width="56" height="56" className="latido h-14 w-14 rounded-2xl" />
        <div className="barra-mini"><i /></div>
      </div>
    </div>
  );
}
