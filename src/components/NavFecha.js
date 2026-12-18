'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { sumarDias, fechaBogota, esFecha } from '@/lib/tiempo';
import { Girando } from '@/components/cliente';

/** Elegir el día con flechas (anterior / siguiente), calendario y "Hoy". Cada cambio actualiza la lista solo, sin botón "Ver". */
export function NavFecha({ fecha, ruta }) {
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const ir = (f) => esFecha(f) && empezar(() => router.push(`${ruta}?fecha=${f}`));
  const hoy = fechaBogota();
  return (
    <div className="card mb-4 flex flex-wrap items-end gap-3" aria-busy={pendiente}>
      <button type="button" className="btn-2" aria-label="Día anterior" onClick={() => ir(sumarDias(fecha, -1))}><ChevronLeft size={18} /></button>
      <label>
        <span className="text-xs font-medium text-suave">Fecha</span>
        <input type="date" value={fecha} onChange={(e) => ir(e.target.value)} />
      </label>
      <button type="button" className="btn-2" aria-label="Día siguiente" onClick={() => ir(sumarDias(fecha, 1))}><ChevronRight size={18} /></button>
      {fecha !== hoy && <button type="button" className="btn-2" onClick={() => ir(hoy)}><CalendarDays size={16} />Hoy</button>}
      {pendiente && <span className="flex items-center gap-2 pb-2 text-sm text-suave"><Girando />Cargando…</span>}
    </div>
  );
}
