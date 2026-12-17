'use server';
import { z } from 'zod';
import { exigirBarbero } from '@/lib/sesion';
import { clienteAdmin } from '@/lib/supabase/admin';
import { guardarCita } from '@/lib/reservas';
import { volver, validar } from '@/lib/mensajes';
import { estadoSuscripcion, normalizarCelular, precioEfectivo } from '@/lib/reglas';
import { fechaBogota } from '@/lib/tiempo';
import { avisarBarbero } from '@/lib/push';

// Solo se vuelve a /barbero o a la lista de citas (con sus filtros, que son letras, números y símbolos simples de una dirección).
const segura = (ruta) => (/^\/(barbero|admin\/citas)(\?[A-Za-z0-9_=&%.:-]{0,300})?$/.test(ruta) ? ruta : '/barbero');

export async function marcarCita(formData) {
  const { db, user } = await exigirBarbero({ escribir: true });
  const ruta = segura(String(formData.get('ruta')));
  const d = validar(z.object({
    id: z.uuid(), estado: z.enum(['completada', 'no_asistio', 'cancelada']),
    pago: z.enum(['efectivo', 'nequi', 'daviplata', 'tarjeta', 'transferencia']),
    propina: z.coerce.number().int().min(0),
  }), formData, ruta);
  const cobrada = d.estado === 'completada';
  // La función de la base valida que la cita sea suya (o que sea admin).
  const { error } = await db.rpc('marcar_cita', { p_cita: d.id, p_estado: d.estado, p_pago: cobrada ? d.pago : null, p_propina: cobrada ? d.propina : 0 });
  if (!error && d.estado === 'cancelada') avisarBarbero(d.id, 'Cita cancelada', { excepto: user.id });
  volver(ruta, error ? 'error' : 'ok', error ? 'No se pudo actualizar la cita' : 'Cita actualizada');
}

/** Cliente que llega sin cita: queda a nombre de quien lo registra, desde ya. */
export async function clienteSinCita(formData) {
  const { barberiaId, miembro } = await exigirBarbero({ escribir: true });
  const d = validar(z.object({
    nombre: z.string().trim().min(2, 'Falta el nombre').max(60), celular: z.string(), servicio: z.uuid('Elige un servicio'),
  }), formData, '/barbero');
  const telefono = d.celular ? normalizarCelular(d.celular) : null;
  if (d.celular && !telefono) volver('/barbero', 'error', 'Celular no válido');

  const db = clienteAdmin();
  const [{ data: servicio }, { data: barbero }, { data: susc }, { data: cruce }] = await Promise.all([
    db.from('servicios').select('id, duracion_min, precio').eq('id', d.servicio).eq('barberia_id', barberiaId).eq('activo', true).maybeSingle(),
    db.from('equipo').select('id, comision_pct').eq('id', miembro.id).single(),
    db.from('suscripciones').select('vence_el, dias_gracia').eq('barberia_id', barberiaId).maybeSingle(),
    db.from('equipo_servicios').select('precio').eq('equipo_id', miembro.id).eq('servicio_id', d.servicio).maybeSingle(),
  ]);
  if (!miembro.barberias.activa || estadoSuscripcion(susc, fechaBogota()) === 'suspendida') volver('/barbero', 'error', 'Suscripción suspendida');
  if (!servicio) volver('/barbero', 'error', 'Servicio no disponible');
  let fallo;
  try { await guardarCita({ barberiaId, barbero, servicio: { ...servicio, precio: precioEfectivo(servicio, cruce) }, inicio: new Date(), nombre: d.nombre, telefono, origen: 'sin_cita' }); }
  catch (e) { fallo = e.message === 'Esa hora ya fue tomada, elige otra' ? 'Ya tienes una cita que se cruza con este servicio' : e.message; }
  if (fallo) volver('/barbero', 'error', fallo);
  volver('/barbero', 'ok', 'Cliente registrado; márcalo como cobrado al terminar');
}
