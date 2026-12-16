import 'server-only';
import { clienteAdmin } from './supabase/admin.js';
import { barberiaPublica, horasDisponibles } from './reservas.js';
import { citaCambiable } from './reglas.js';

/** La cita de un link, con lo necesario para saber si todavía se puede cambiar. */
export async function citaPorToken(token) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const { data } = await clienteAdmin().from('citas')
    .select('id, inicio, fin, estado, precio, barberia_id, equipo_id, servicios(nombre), equipo(nombre_publico, foto_url), barberias(nombre, slug, direccion)')
    .eq('token_gestion', token).maybeSingle();
  if (!data) return null;
  return { ...data, cambiable: citaCambiable(data) };
}

/** Horas a las que se puede mover la cita ese día. Lanza un mensaje legible si ya no aplica. */
export async function horasParaMover(cita, fecha) {
  const b = await barberiaPublica(cita.barberias.slug);
  if (!b?.abierta || !b.barberos.some((x) => x.id === cita.equipo_id)) {
    throw new Error('Esta barbería no recibe cambios en línea por ahora. Escríbele por WhatsApp.');
  }
  return horasDisponibles({
    barberiaId: cita.barberia_id, barberoId: cita.equipo_id, fecha, excluirCita: cita.id,
    duracion: (new Date(cita.fin) - new Date(cita.inicio)) / 60000,
  });
}
