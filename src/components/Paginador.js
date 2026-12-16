import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function Paso({ href, etiqueta, children }) {
  return href
    ? <Link className="btn-2" href={href} aria-label={etiqueta}>{children}</Link>
    : <span className="btn-2 pointer-events-none opacity-40" aria-disabled="true">{children}</span>;
}

/** Paginación por enlaces (sin JavaScript en el navegador). enlace(cambios) devuelve la dirección con los filtros actuales. */
export function Paginador({ pagina, paginas, total, por, opciones, enlace }) {
  if (!total) return null;
  const desde = (pagina - 1) * por + 1;
  const hasta = Math.min(total, pagina * por);
  return (
    <nav aria-label="Paginación" className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p className="text-sm text-suave">Mostrando {desde} a {hasta} de {total}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-suave">Por página</span>
        {opciones.map((n) => (n === por
          ? <strong key={n} className="px-1 text-sm">{n}</strong>
          : <Link key={n} className="px-1 text-sm underline" href={enlace({ por: n, pagina: 1 })}>{n}</Link>))}
        <Paso etiqueta="Página anterior" href={pagina > 1 ? enlace({ pagina: pagina - 1 }) : null}><ChevronLeft size={16} />Anterior</Paso>
        <span className="text-sm tabular-nums">Página {pagina} de {paginas}</span>
        <Paso etiqueta="Página siguiente" href={pagina < paginas ? enlace({ pagina: pagina + 1 }) : null}>Siguiente<ChevronRight size={16} /></Paso>
      </div>
    </nav>
  );
}
