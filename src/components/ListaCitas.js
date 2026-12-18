import { hora, diaCorto, diaSemana, fechaBogota } from '@/lib/tiempo';
import { pesos } from '@/lib/reglas';
import { marcarCita } from '@/app/barbero/acciones';
import { Estado, Vacio } from './ui';
import { Enviar, InputPesos } from './cliente';

function FormCobro({ c, ruta, botones, className }) {
  return (
    <form action={marcarCita} className={className}>
      <input type="hidden" name="id" value={c.id} />
      <input type="hidden" name="ruta" value={ruta} />
      <select name="pago" className="!w-40" aria-label="Medio de pago" defaultValue={c.pago ?? 'efectivo'}>
        <option value="efectivo">Efectivo</option><option value="nequi">Nequi</option><option value="daviplata">Daviplata</option>
        <option value="tarjeta">Tarjeta</option><option value="transferencia">Transferencia</option>
      </select>
      <InputPesos name="propina" required={false} placeholder="Propina" aria-label="Propina" defaultValue={c.propina || ''} className="!w-28" />
      {botones.map(([valor, texto, clase]) => <Enviar key={valor} className={clase} name="estado" value={valor}>{texto}</Enviar>)}
    </form>
  );
}

export function ListaCitas({ citas, ruta, conBarbero = false, barberos, pasar, fecha, vacio = 'No hay citas este día.' }) {
  if (!citas?.length) return <Vacio>{vacio}</Vacio>;
  const hayAuto = citas.some((c) => c.cobro_auto && !c.liquidacion_id);
  return (<>
    {hayAuto && <p className="mb-3 text-sm text-suave">Las citas que ya terminaron se cobran solas en efectivo. Si alguien no llegó o pagó con otro medio, corrígelo en la cita.</p>}
    {citas.map((c) => {
    const malo = ['cancelada', 'no_asistio'].includes(c.estado);     // en rojo
    const dia = fechaBogota(new Date(c.inicio));
    return (
    <div key={c.id} className={`card mb-3 ${malo ? '!border-mal/50 bg-mal/5' : ''}`}>
      {/* Celular: hora y estado arriba; cliente y precio abajo. Pantalla ancha: todo en una fila. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 sm:grid-cols-[8rem_minmax(0,1fr)_auto_auto]">
        <div className="order-1 flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-col sm:items-start">
          <p className={`whitespace-nowrap text-lg font-bold leading-tight ${malo ? 'text-mal' : 'text-acento'}`}>{hora(c.inicio)}</p>
          <span className={`dia ${malo ? 'dia-mal' : `dia-${diaSemana(dia)}`}`}>{diaCorto(dia)}</span>
        </div>
        <div className="order-2 flex min-w-0 flex-wrap items-center justify-end gap-2 sm:order-4">
          <Estado valor={c.estado} />
          {c.pago && <span className="text-xs text-suave">{c.pago}{c.cobro_auto && ' · auto'}</span>}
        </div>
        <div className="order-3 col-span-2 min-w-0 break-words sm:order-2 sm:col-span-1">
          <p className="font-semibold">{c.clientes?.nombre}</p>
          <p className="text-sm text-suave">{c.servicios?.nombre}{conBarbero && ` con ${c.equipo?.nombre_publico}`}, {c.clientes?.telefono ?? 'sin celular'}</p>
        </div>
        <p className={`order-4 col-span-2 font-semibold tabular-nums sm:order-3 sm:col-span-1 ${malo ? 'text-mal line-through' : ''}`}>{pesos(c.precio)}</p>
      </div>
      {['confirmada', 'en_curso'].includes(c.estado) && (
        <FormCobro c={c} ruta={ruta} className="mt-4 flex flex-wrap gap-2 border-t border-borde pt-4"
          botones={[['completada', 'Cobrar', 'btn'], ['no_asistio', 'No asistió', 'btn-2'], ['cancelada', 'Cancelar cita', 'btn-2']]} />
      )}
      {/* Cobrada sola o por una persona: se puede corregir mientras no esté en una liquidación. */}
      {['completada', 'no_asistio'].includes(c.estado) && !c.liquidacion_id && (
        <details className="mt-3 text-sm" open={false}>
          <summary className="cursor-pointer text-suave">
            {c.cobro_auto ? 'Cobrada automáticamente · revisar o corregir' : 'Corregir'}
          </summary>
          <FormCobro c={c} ruta={ruta} className="mt-3 flex flex-wrap gap-2"
            botones={c.estado === 'completada'
              ? [['completada', 'Guardar cobro', 'btn'], ['no_asistio', 'No asistió', 'btn-2']]
              : [['completada', 'Sí asistió: cobrar', 'btn']]} />
        </details>
      )}
      {pasar && c.estado === 'confirmada' && barberos?.some((b) => b.id !== c.equipo_id) && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-suave">Pasar a otro barbero</summary>
          <form action={pasar} className="mt-2 flex max-w-sm gap-2">
            <input type="hidden" name="id" value={c.id} /><input type="hidden" name="fecha" value={fecha} /><input type="hidden" name="ruta" value={ruta} />
            <select name="barbero" aria-label="Barbero">{barberos.filter((b) => b.id !== c.equipo_id).map((b) => <option key={b.id} value={b.id}>{b.nombre_publico}</option>)}</select>
            <Enviar className="btn-2">Pasar</Enviar>
          </form>
        </details>
      )}
    </div>
    );
    })}
  </>);
}
