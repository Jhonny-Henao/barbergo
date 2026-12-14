import { hora } from '@/lib/tiempo';
import { pesos } from '@/lib/reglas';
import { marcarCita } from '@/app/barbero/acciones';
import { Estado, Vacio } from './ui';
import { Enviar } from './cliente';

export function ListaCitas({ citas, ruta, conBarbero = false, barberos, pasar, fecha }) {
  if (!citas?.length) return <Vacio>No hay citas este día.</Vacio>;
  return citas.map((c) => (
    <div key={c.id} className="card mb-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="w-24 shrink-0 text-lg font-bold text-acento">{hora(c.inicio)}</p>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{c.clientes?.nombre}</p>
          <p className="text-sm text-suave">{c.servicios?.nombre}{conBarbero && ` con ${c.equipo?.nombre_publico}`}, {c.clientes?.telefono ?? 'sin celular'}</p>
        </div>
        <p className="font-semibold tabular-nums">{pesos(c.precio)}</p>
        <Estado valor={c.estado} />
        {c.pago && <span className="text-xs text-suave">{c.pago}</span>}
      </div>
      {['confirmada', 'en_curso'].includes(c.estado) && (
        <form action={marcarCita} className="mt-4 flex flex-wrap gap-2 border-t border-borde pt-4">
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="ruta" value={ruta} />
          <select name="pago" className="!w-40" aria-label="Medio de pago">
            <option value="efectivo">Efectivo</option><option value="nequi">Nequi</option><option value="daviplata">Daviplata</option>
            <option value="tarjeta">Tarjeta</option><option value="transferencia">Transferencia</option>
          </select>
          <input name="propina" type="number" min="0" placeholder="Propina" className="!w-28" />
          <Enviar className="btn" name="estado" value="completada">Cobrar</Enviar>
          <Enviar className="btn-2" name="estado" value="no_asistio">No asistió</Enviar>
          <Enviar className="btn-2" name="estado" value="cancelada">Cancelar cita</Enviar>
        </form>
      )}
      {pasar && c.estado === 'confirmada' && barberos?.some((b) => b.id !== c.equipo_id) && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-suave">Pasar a otro barbero</summary>
          <form action={pasar} className="mt-2 flex max-w-sm gap-2">
            <input type="hidden" name="id" value={c.id} /><input type="hidden" name="fecha" value={fecha} />
            <select name="barbero" aria-label="Barbero">{barberos.filter((b) => b.id !== c.equipo_id).map((b) => <option key={b.id} value={b.id}>{b.nombre_publico}</option>)}</select>
            <Enviar className="btn-2">Pasar</Enviar>
          </form>
        </details>
      )}
    </div>
  ));
}
