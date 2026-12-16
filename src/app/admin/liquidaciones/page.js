import { todasLasFilas } from '@/lib/consultas';
import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Seccion, Estado, Vacio } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { pesos, ganancia } from '@/lib/reglas';
import { fechaBogota } from '@/lib/tiempo';
import { liquidar, marcarPagada, anular, crearAdelanto, borrarAdelanto } from './acciones';

export default async function Liquidaciones({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { error, ok } = await searchParams;
  const hoy = fechaBogota();
  const [{ data: equipo }, citas, { data: adelantos }, { data: lista }] = await Promise.all([
    db.from('equipo').select('id, nombre_publico').eq('barberia_id', barberiaId).order('nombre_publico'),
    todasLasFilas((a, b) => db.from('citas').select('equipo_id, precio, comision_pct, propina').eq('barberia_id', barberiaId).eq('estado', 'completada').is('liquidacion_id', null)
      .order('inicio').order('id').range(a, b)),
    db.from('adelantos').select('id, equipo_id, monto, fecha, motivo').eq('barberia_id', barberiaId).is('liquidacion_id', null).order('fecha'),
    db.from('liquidaciones').select('id, equipo_id, desde, hasta, total, pagada_en').eq('barberia_id', barberiaId).order('hasta', { ascending: false }).limit(50),
  ]);
  const nombre = Object.fromEntries((equipo ?? []).map((m) => [m.id, m.nombre_publico]));
  const pendientes = (equipo ?? []).map((m) => {
    const suyas = citas.filter((c) => c.equipo_id === m.id);
    const ganado = suyas.reduce((t, c) => t + ganancia(c), 0);
    const adelantado = (adelantos ?? []).filter((a) => a.equipo_id === m.id).reduce((t, a) => t + a.monto, 0);
    return { ...m, n: suyas.length, ganado, adelantado };
  }).filter((m) => m.n || m.adelantado);
  const opciones = equipo?.map((m) => <option key={m.id} value={m.id}>{m.nombre_publico}</option>);

  return (
    <>
      <Titulo detalle="Lo que se le debe y lo que ya se le pagó a cada barbero">Liquidaciones</Titulo>
      <Aviso error={error} ok={ok} />
      <Seccion titulo="Pendiente por liquidar" sinRelleno className="mb-4">
        {pendientes.length === 0 ? <div className="p-5"><Vacio>Todo está liquidado.</Vacio></div> : (
          <table className="tabla"><thead><tr><th>Barbero</th><th>Servicios</th><th>Comisión y propinas</th><th>Adelantos</th><th>Se le debe</th></tr></thead>
            <tbody>{pendientes.map((m) => (
              <tr key={m.id}><td className="font-semibold">{m.nombre_publico}</td><td>{m.n}</td><td>{pesos(m.ganado)}</td><td>{pesos(m.adelantado)}</td><td className="font-bold text-acento">{pesos(m.ganado - m.adelantado)}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Seccion>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Seccion titulo="Liquidar">
          <form action={liquidar} className="grid grid-cols-2 gap-3">
            <label className="col-span-2">Barbero<select name="equipo">{opciones}</select></label>
            <Campo etiqueta="Desde" name="desde" type="date" defaultValue={`${hoy.slice(0, 7)}-01`} />
            <Campo etiqueta="Hasta" name="hasta" type="date" defaultValue={hoy} />
            <Enviar className="btn col-span-2">Crear liquidación</Enviar>
          </form>
        </Seccion>
        <Seccion titulo="Adelanto o vale">
          <form action={crearAdelanto} className="grid grid-cols-2 gap-3">
            <label className="col-span-2">Barbero<select name="equipo">{opciones}</select></label>
            <Campo etiqueta="Monto" name="monto" type="number" min="1" />
            <Campo etiqueta="Fecha" name="fecha" type="date" defaultValue={hoy} />
            <label className="col-span-2">Motivo (opcional)<input name="motivo" maxLength={100} /></label>
            <Enviar className="btn-2 col-span-2">Registrar adelanto</Enviar>
          </form>
          {adelantos?.map((a) => (
            <form key={a.id} action={borrarAdelanto} className="mt-3 flex items-center justify-between gap-2 border-t border-borde pt-3 text-sm">
              <input type="hidden" name="id" value={a.id} />
              <p>{nombre[a.equipo_id]}: <b>{pesos(a.monto)}</b><span className="text-suave"> el {a.fecha}{a.motivo && `, ${a.motivo}`}</span></p>
              <Enviar className="btn-2">Borrar</Enviar>
            </form>
          ))}
        </Seccion>
      </div>

      <Seccion titulo="Historial" sinRelleno>
        {!lista?.length ? <div className="p-5"><Vacio>Aún no hay liquidaciones.</Vacio></div> : (
          <table className="tabla"><thead><tr><th>Barbero</th><th>Periodo</th><th>Total</th><th>Estado</th><th></th></tr></thead>
            <tbody>{lista.map((l) => (
              <tr key={l.id}>
                <td className="font-semibold">{nombre[l.equipo_id]}</td><td className="whitespace-nowrap">{l.desde} a {l.hasta}</td><td>{pesos(l.total)}</td>
                <td><Estado valor={l.pagada_en ? 'pagada' : 'pendiente'} /></td>
                <td>{!l.pagada_en && (
                  <div className="flex gap-2">
                    <form action={marcarPagada}><input type="hidden" name="id" value={l.id} /><Enviar>Marcar pagada</Enviar></form>
                    <form action={anular}><input type="hidden" name="id" value={l.id} /><Enviar className="btn-2">Anular</Enviar></form>
                  </div>
                )}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Seccion>
    </>
  );
}
