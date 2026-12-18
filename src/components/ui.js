import { InputPesos } from './cliente';
export function Titulo({ children, detalle, accion }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{children}</h1>{detalle && <p className="mt-1 text-sm text-suave">{detalle}</p>}</div>
      {accion}
    </div>
  );
}

export function Aviso({ error, ok }) {
  if (error) return <p role="alert" className="mb-4 rounded-lg border border-mal/40 bg-mal/10 p-3 text-sm text-mal">{error}</p>;
  if (ok) return <p role="status" className="mb-4 rounded-lg border border-ok/40 bg-ok/10 p-3 text-sm text-ok">{ok}</p>;
  return null;
}

export function Campo({ etiqueta, ...props }) {
  if (props.type === 'pesos') { const { type, ...resto } = props; return <label>{etiqueta}<InputPesos {...resto} /></label>; }   // dinero: se ve 100.000
  return <label>{etiqueta}<input required {...props} /></label>;
}

export function Dato({ titulo, valor, nota, icono: Icono }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between gap-2"><p className="text-sm text-suave">{titulo}</p>{Icono && <Icono size={18} className="text-acento" />}</div>
      <p className="mt-2 text-xl font-bold tabular-nums sm:text-3xl">{valor}</p>
      {nota && <p className="mt-1 text-xs text-suave">{nota}</p>}
    </div>
  );
}

export function Seccion({ titulo, children, className = '', sinRelleno = false }) {
  return (
    <section className={`card ${sinRelleno ? '!p-0' : ''} ${className}`}>
      {titulo && <h2 className={`font-semibold ${sinRelleno ? 'border-b border-borde p-5' : 'mb-4'}`}>{titulo}</h2>}
      {sinRelleno ? <div className="overflow-x-auto">{children}</div> : children}
    </section>
  );
}

/** datos: [{ etiqueta, valor, detalle }] */
export function Barras({ datos, formato }) {
  const max = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <div className="flex h-52 items-end gap-1.5" role="img" aria-label={datos.map((d) => `${d.detalle}: ${formato(d.valor)}`).join('; ')}>
      {datos.map((d) => (
        <div key={d.detalle} className="group flex h-full flex-1 flex-col justify-end" title={`${d.detalle}: ${formato(d.valor)}`}>
          <div className="rounded-t bg-acento/85 group-hover:bg-acento" style={{ height: `${Math.max(d.valor ? 4 : 1, (d.valor / max) * 100)}%` }} />
          <p className="mt-2 text-center text-[10px] text-suave">{d.etiqueta}</p>
        </div>
      ))}
    </div>
  );
}

const TONOS = { ok: 'bg-ok/15 text-ok', alerta: 'bg-alerta/15 text-alerta', mal: 'bg-mal/15 text-mal', neutro: 'bg-panel-2 text-suave' };
const ESTADOS = { activa: 'ok', completada: 'ok', pagada: 'ok', confirmada: 'alerta', por_vencer: 'alerta', en_gracia: 'alerta', pendiente: 'alerta',
  suspendida: 'mal', no_asistio: 'mal', desactivada: 'mal', cancelada: 'mal' };
export function Estado({ valor }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONOS[ESTADOS[valor] ?? 'neutro']}`}>{valor.replace('_', ' ')}</span>;
}

export function Vacio({ children }) {
  return <p className="rounded-xl border border-dashed border-borde p-6 text-center text-sm text-suave">{children}</p>;
}
