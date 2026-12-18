import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { numerosDePagina } from '@/lib/citas';

function Flecha({ href, etiqueta, children }) {
  return href
    ? <Link className="pag-btn" href={href} aria-label={etiqueta}>{children}</Link>
    : <span className="pag-btn pag-off" aria-disabled="true" aria-label={etiqueta}>{children}</span>;
}

/** Paginación por enlaces (sin JavaScript en el navegador). enlace(cambios) devuelve la dirección con los filtros actuales. */
export function Paginador({ pagina, paginas, total, por, opciones, enlace }) {
  if (!total) return null;
  const desde = (pagina - 1) * por + 1;
  const hasta = Math.min(total, pagina * por);
  return (
    <nav aria-label="Paginación" className="pag">
      <p className="text-sm text-suave">Mostrando <b className="text-texto">{desde}–{hasta}</b> de <b className="text-texto">{total}</b></p>
      <div className="pag-paginas">
        <Flecha etiqueta="Página anterior" href={pagina > 1 ? enlace({ pagina: pagina - 1 }) : null}><ChevronLeft size={18} /></Flecha>
        {numerosDePagina(pagina, paginas).map((n, i) => (n === null
          ? <span key={`s${i}`} className="px-1 text-suave" aria-hidden="true">…</span>
          : n === pagina
            ? <span key={n} className="pag-btn pag-act" aria-current="page">{n}</span>
            : <Link key={n} className="pag-btn" href={enlace({ pagina: n })} aria-label={`Página ${n}`}>{n}</Link>))}
        <Flecha etiqueta="Página siguiente" href={pagina < paginas ? enlace({ pagina: pagina + 1 }) : null}><ChevronRight size={18} /></Flecha>
      </div>
      <div className="pag-por" role="group" aria-label="Citas por página">
        <span className="text-sm text-suave">Por página</span>
        {opciones.map((n) => (n === por
          ? <span key={n} className="pag-btn pag-act" aria-current="true">{n}</span>
          : <Link key={n} className="pag-btn" href={enlace({ por: n, pagina: 1 })}>{n}</Link>))}
      </div>
    </nav>
  );
}
