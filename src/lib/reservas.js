import 'server-only';
import { clienteAdmin } from './supabase/admin.js';
import { horasLibres } from './disponibilidad.js';
import { avisarBarbero } from './push.js';
import { estadoSuscripcion, MAX_CITAS_ACTIVAS, DIAS_MAXIMOS } from './reglas.js';
import { aInstante, fechaBogota, sumarDias, diaCorto, hora } from './tiempo.js';
import { armarDias } from './agenda.js';

/** Datos públicos de una barbería. null si no existe. */
export async function barberiaPublica(slug) {
  const db = clienteAdmin();
  const { data: b } = await db.from('barberias').select('id, slug, nombre, direccion, logo_url, activa').eq('slug', slug).maybeSingle();
  if (!b) return null;
  const [{ data: susc }, { data: barberos }, { data: servicios }, { data: cruces }] = await Promise.all([
    db.from('suscripciones').select('vence_el, dias_gracia').eq('barberia_id', b.id).maybeSingle(),
    db.from('equipo').select('id, nombre_publico, comision_pct, foto_url').eq('barberia_id', b.id).eq('activo', true).eq('atiende_clientes', true).order('nombre_publico'),
    db.from('servicios').select('id, nombre, duracion_min, precio').eq('barberia_id', b.id).eq('activo', true).order('precio'),
    db.from('equipo_servicios').select('equipo_id, servicio_id, precio').eq('barberia_id', b.id),
  ]);
  const abierta = b.activa && estadoSuscripcion(susc, fechaBogota()) !== 'suspendida';
  return { ...b, abierta, barberos: barberos ?? [], servicios: servicios ?? [], cruces: cruces ?? [] };
}

export async function horasDisponibles({ barberiaId, barberoId, duracion, fecha, excluirCita }) {
  const hoy = fechaBogota();
  if (fecha < hoy || fecha > sumarDias(hoy, DIAS_MAXIMOS)) return [];
  const db = clienteAdmin();
  const desde = aInstante(fecha, '00:00').toISOString();
  const hasta = aInstante(sumarDias(fecha, 1), '00:00').toISOString();
  const [h, c, bl] = await Promise.all([
    db.from('horarios').select('dia_semana, desde, hasta').eq('barberia_id', barberiaId).eq('equipo_id', barberoId),
    db.from('citas').select('id, inicio, fin').eq('equipo_id', barberoId).in('estado', ['confirmada', 'en_curso', 'completada']).lt('inicio', hasta).gt('fin', desde),
    db.from('bloqueos').select('inicio, fin').eq('equipo_id', barberoId).lt('inicio', hasta).gt('fin', desde),
  ]);
  if (h.error || c.error || bl.error) throw new Error('No se pudo consultar la agenda');
  return horasLibres({ fecha, duracion, horarios: h.data, ocupados: [...c.data.filter((x) => x.id !== excluirCita), ...bl.data] });
}

/** Horas libres de los próximos 31 días, con una sola ida a la base. */
export async function agendaPublica({ barberiaId, barberoId, duracion }) {
  const hoy = fechaBogota();
  const desde = aInstante(hoy, '00:00').toISOString();
  const hasta = aInstante(sumarDias(hoy, DIAS_MAXIMOS + 1), '00:00').toISOString();
  const db = clienteAdmin();
  const [h, c, bl] = await Promise.all([
    db.from('horarios').select('dia_semana, desde, hasta').eq('barberia_id', barberiaId).eq('equipo_id', barberoId),
    db.from('citas').select('inicio, fin').eq('equipo_id', barberoId).in('estado', ['confirmada', 'en_curso', 'completada']).lt('inicio', hasta).gt('fin', desde).limit(1000),
    db.from('bloqueos').select('inicio, fin').eq('equipo_id', barberoId).lt('inicio', hasta).gt('fin', desde),
  ]);
  if (h.error || c.error || bl.error) throw new Error('No se pudo consultar la agenda');
  return armarDias({ duracion, horarios: h.data, ocupados: [...c.data, ...bl.data], total: DIAS_MAXIMOS + 1 });
}

/** Las citas hechas desde este dispositivo en esta barbería. */
export async function misCitas(barberiaId, tokens) {
  if (!tokens.length) return [];
  const { data } = await clienteAdmin().from('citas')
    .select('token_gestion, inicio, estado, precio, equipo_id, servicio_id, equipo(nombre_publico, foto_url), servicios(nombre)')
    .eq('barberia_id', barberiaId).in('token_gestion', tokens).order('inicio', { ascending: false });
  return (data ?? []).map((c) => ({
    token: c.token_gestion, estado: c.estado, precio: c.precio, barberoId: c.equipo_id, servicioId: c.servicio_id,
    barbero: c.equipo?.nombre_publico, foto: c.equipo?.foto_url, servicio: c.servicios?.nombre,
    cuando: `${diaCorto(fechaBogota(new Date(c.inicio)))}, ${hora(c.inicio)}`,
    proxima: c.estado === 'confirmada' && new Date(c.inicio) > new Date(),
  }));
}

async function clienteId(db, barberiaId, nombre, telefono) {
  if (telefono) {
    // Si el celular ya existe NO se sobrescribe el nombre (evita que un tercero lo cambie).
    const { data } = await db.from('clientes').select('id').eq('barberia_id', barberiaId).eq('telefono', telefono).maybeSingle();
    if (data) return data.id;
  }
  const { data, error } = await db.from('clientes')
    .insert({ barberia_id: barberiaId, nombre, telefono, acepto_datos_en: telefono ? new Date().toISOString() : null })
    .select('id').single();
  if (error) throw new Error('No se pudo guardar el cliente');
  return data.id;
}

/** Inserta la cita. La base de datos rechaza cruces (código 23P01). */
export async function guardarCita({ barberiaId, barbero, servicio, inicio, nombre, telefono, origen }) {
  const db = clienteAdmin();
  const id = await clienteId(db, barberiaId, nombre, telefono);
  if (origen === 'web') {
    const { count } = await db.from('citas').select('id', { count: 'exact', head: true })
      .eq('cliente_id', id).eq('estado', 'confirmada').gt('inicio', new Date().toISOString());
    if (count >= MAX_CITAS_ACTIVAS) throw new Error(`Ya tienes ${MAX_CITAS_ACTIVAS} citas activas`);
  }
  const { data, error } = await db.from('citas').insert({
    barberia_id: barberiaId, equipo_id: barbero.id, servicio_id: servicio.id, cliente_id: id,
    inicio: inicio.toISOString(), fin: new Date(inicio.getTime() + servicio.duracion_min * 60000).toISOString(),
    precio: servicio.precio, comision_pct: barbero.comision_pct, origen,
  }).select('id, token_gestion').single();
  if (error) throw new Error(error.code === '23P01' ? 'Esa hora ya fue tomada, elige otra' : 'No se pudo guardar la cita');
  if (origen === 'web') avisarBarbero(data.id, 'Nueva reserva');
  return data.token_gestion;
}
