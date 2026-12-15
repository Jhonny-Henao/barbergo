import { aInstante, sumarDias } from './tiempo.js';

/** Citas de un día. RLS limita al barbero a las suyas. */
export async function citasDelDia(db, barberiaId, fecha, equipoId) {
  let q = db.from('citas')
    .select('id, equipo_id, inicio, estado, precio, comision_pct, propina, pago, cobro_auto, liquidacion_id, clientes(nombre, telefono), servicios(nombre), equipo(nombre_publico)')
    .eq('barberia_id', barberiaId)
    .gte('inicio', aInstante(fecha, '00:00').toISOString())
    .lt('inicio', aInstante(sumarDias(fecha, 1), '00:00').toISOString())
    .order('inicio');
  if (equipoId) q = q.eq('equipo_id', equipoId);
  const { data, error } = await q;
  if (error) throw new Error('No se pudo cargar la agenda');
  return data;
}
