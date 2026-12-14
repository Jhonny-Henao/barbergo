'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { barberiaPublica, horasDisponibles, guardarCita } from '@/lib/reservas';
import { volver, validar } from '@/lib/mensajes';
import { revisarAbuso } from '@/lib/antiabuso';
import { normalizarCelular } from '@/lib/reglas';
import { esFecha, fechaBogota } from '@/lib/tiempo';

export async function reservar(formData) {
  const slug = String(formData.get('slug'));
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) redirect('/');
  const ruta = `/b/${slug}?${new URLSearchParams({
    barbero: String(formData.get('barbero')), servicio: String(formData.get('servicio')), fecha: String(formData.get('fecha')),
  })}`;
  const d = validar(z.object({
    barbero: z.uuid(), servicio: z.uuid(), fecha: z.string().refine(esFecha, 'Fecha no válida'),
    inicio: z.iso.datetime('Elige una hora'),
    nombre: z.string().trim().min(2, 'Escribe tu nombre').max(60),
    celular: z.string().refine(normalizarCelular, 'Escribe un celular válido (10 dígitos)'),
    acepto: z.literal('on', 'Debes autorizar el uso de tus datos'),
  }), formData, ruta);

  // Todo se vuelve a validar en el servidor: nada del formulario se da por cierto.
  const b = await barberiaPublica(slug);
  if (!b?.abierta) volver(ruta, 'error', 'Esta barbería no está recibiendo reservas');
  const barbero = b.barberos.find((x) => x.id === d.barbero);
  const servicio = b.servicios.find((x) => x.id === d.servicio);
  if (!barbero || !servicio || !b.cruces.some((c) => c.equipo_id === barbero.id && c.servicio_id === servicio.id)) volver(ruta, 'error', 'Opción no disponible');
  const inicio = new Date(d.inicio);
  if (fechaBogota(inicio) !== d.fecha) volver(ruta, 'error', 'Hora no válida');
  const libres = await horasDisponibles({ barberiaId: b.id, barberoId: barbero.id, duracion: servicio.duracion_min, fecha: d.fecha });
  if (!libres.some((h) => h.getTime() === inicio.getTime())) volver(ruta, 'error', 'Esa hora ya no está disponible');

  const rechazo = await revisarAbuso({ celular: normalizarCelular(d.celular), captcha: formData.get('cf-turnstile-response') });
  if (rechazo) volver(ruta, 'error', rechazo);

  let token; let fallo;
  try {
    token = await guardarCita({ barberiaId: b.id, barbero, servicio, inicio, nombre: d.nombre, telefono: normalizarCelular(d.celular), origen: 'web' });
  } catch (e) { fallo = e.message; }
  if (fallo) volver(ruta, 'error', fallo);

  const store = await cookies();
  store.set('bg_cliente', JSON.stringify({ nombre: d.nombre, celular: d.celular }),
    { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 365, path: '/' });
  redirect(`/cita/${token}`);
}

export async function olvidarme(formData) {
  (await cookies()).delete('bg_cliente');
  const slug = String(formData.get('slug'));
  redirect(/^[a-z0-9-]{3,40}$/.test(slug) ? `/b/${slug}` : '/');
}
