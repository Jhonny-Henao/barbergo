'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { urlCitas } from '@/lib/citas';
import { sumarDias, fechaBogota } from '@/lib/tiempo';
import { Girando } from '@/components/cliente';

const ETIQUETA = 'text-xs font-medium text-suave';

/** Filtros de "Por día" y "Por barbero": se aplican solos al elegir, sin botón. */
export function FiltrosCitas({ f, equipo }) {
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const ir = (cambios) => empezar(() => router.push(urlCitas(f, { pagina: 1, ...cambios })));
  const fechaValida = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);

  if (f.vista === 'barbero') {
    return (
      <div className="card mb-4 flex flex-wrap items-end gap-3" aria-busy={pendiente}>
        <label className="min-w-52 flex-1">
          <span className={ETIQUETA}>Barbero</span>
          <select value={f.barbero} onChange={(e) => ir({ barbero: e.target.value })}>
            {equipo.map((b) => <option key={b.id} value={b.id}>{b.nombre_publico}{b.activo ? '' : ' (inactivo)'}</option>)}
          </select>
        </label>
        <label>
          <span className={ETIQUETA}>Fecha (opcional)</span>
          <input type="date" value={f.dia} onChange={(e) => ir({ dia: fechaValida(e.target.value) ? e.target.value : '' })} />
        </label>
        {f.dia && <button type="button" className="btn-2" onClick={() => ir({ dia: '' })}>Ver todas sus fechas</button>}
        {pendiente && <span className="flex items-center gap-2 pb-2 text-sm text-suave"><Girando />Filtrando…</span>}
      </div>
    );
  }

  const hoy = fechaBogota();
  return (
    <div className="card mb-4 flex flex-wrap items-end gap-3" aria-busy={pendiente}>
      <button type="button" className="btn-2" aria-label="Día anterior" onClick={() => ir({ fecha: sumarDias(f.fecha, -1) })}><ChevronLeft size={18} /></button>
      <label>
        <span className={ETIQUETA}>Fecha</span>
        <input type="date" value={f.fecha} onChange={(e) => fechaValida(e.target.value) && ir({ fecha: e.target.value })} />
      </label>
      <button type="button" className="btn-2" aria-label="Día siguiente" onClick={() => ir({ fecha: sumarDias(f.fecha, 1) })}><ChevronRight size={18} /></button>
      {f.fecha !== hoy && <button type="button" className="btn-2" onClick={() => ir({ fecha: hoy })}><CalendarDays size={16} />Hoy</button>}
      {pendiente && <span className="flex items-center gap-2 pb-2 text-sm text-suave"><Girando />Cargando…</span>}
    </div>
  );
}
