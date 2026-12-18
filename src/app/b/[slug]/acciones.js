'use server';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { barberiaPublica, horasDisponibles, guardarCita, agendaPublica } from '@/lib/reservas';
import { revisarAbuso } from '@/lib/antiabuso';
import { recordar, olvidar } from '@/lib/dispositivo';
import { normalizarCelular, precioEfectivo } from '@/lib/reglas';
import { fechaBogota } from '@/lib/tiempo';

const SLUG = /^[a-z0-9-]{3,40}$/;

/** El barbero y el servicio deben ser de esta barbería y estar relacionados. */
async function opcion(slug, barberoId, servicioId) {
  if (!SLUG.test(slug)) return null;
  const b = await barberiaPublica(slug);
  if (!b?.abierta) return null;
  const barbero = b.barberos.find((x) => x.id === barberoId);
  const servicio = b.servicios.find((x) => x.id === servicioId);
  const cruce = barbero && servicio && b.cruces.find((c) => c.equipo_id === barbero.id && c.servicio_id === servicio.id);
  if (!cruce) return null;
  // El precio que se guarda en la cita es el de ESTE barbero para este servicio.
  return { b, barbero, servicio: { ...servicio, precio: precioEfectivo(servicio, cruce) } };
}

export async function consultarAgenda(slug, barberoId, servicioId) {
  const o = await opcion(String(slug), String(barberoId), String(servicioId));
  if (!o) return { error: 'Esa opción ya no está disponible' };
  try {
    return { dias: await agendaPublica({ barberiaId: o.b.id, barberoId: o.barbero.id, duracion: o.servicio.duracion_min }) };
  } catch (e) { return { error: e.message }; }
}

/** Devuelve { error, n } si no se pudo; si se pudo, lleva a la cita. */
export async function reservar(previo, formData) {
  const fallo = (error) => ({ error, n: (previo?.n ?? 0) + 1 });
  const r = z.object({
    slug: z.string().regex(SLUG), barbero: z.uuid(), servicio: z.uuid(),
    inicio: z.iso.datetime('Elige una hora'),
    nombre: z.string().trim().min(2, 'Escribe tu nombre').max(60),
    celular: z.string().refine(normalizarCelular, 'Escribe un celular válido (10 dígitos)'),
    acepto: z.literal('on', 'Debes autorizar el uso de tus datos'),
  }).safeParse(Object.fromEntries(formData));
  if (!r.success) return fallo(r.error.issues[0].message);
  const d = r.data;

  // Todo se vuelve a validar en el servidor: nada del formulario se da por cierto.
  const o = await opcion(d.slug, d.barbero, d.servicio);
  if (!o) return fallo('Esa opción ya no está disponible');
  const inicio = new Date(d.inicio);
  const libres = await horasDisponibles({ barberiaId: o.b.id, barberoId: o.barbero.id, duracion: o.servicio.duracion_min, fecha: fechaBogota(inicio) });
  if (!libres.some((h) => h.getTime() === inicio.getTime())) return fallo('Esa hora ya no está disponible, elige otra');

  const telefono = normalizarCelular(d.celular);
  const rechazo = await revisarAbuso({ barberiaId: o.b.id, celular: telefono, captcha: formData.get('cf-turnstile-response') });
  if (rechazo) return fallo(rechazo);

  let token;
  try {
    token = await guardarCita({ barberiaId: o.b.id, barbero: o.barbero, servicio: o.servicio, inicio, nombre: d.nombre, telefono, origen: 'web' });
  } catch (e) { return fallo(e.message); }

  await recordar({ nombre: d.nombre, celular: d.celular, token });
  redirect(`/cita/${token}?nueva=1`);
}

export async function olvidarme(formData) {
  await olvidar();
  const slug = String(formData.get('slug'));
  redirect(SLUG.test(slug) ? `/b/${slug}` : '/');
}
