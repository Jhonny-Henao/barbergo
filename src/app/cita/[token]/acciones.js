'use server';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { clienteAdmin } from '@/lib/supabase/admin';
import { citaPorToken, horasParaMover } from '@/lib/reprogramar';
import { HORAS_PARA_CANCELAR } from '@/lib/reglas';
import { fechaBogota } from '@/lib/tiempo';
import { volver } from '@/lib/mensajes';
import { avisarBarbero } from '@/lib/push';

const tope = () => new Date(Date.now() + HORAS_PARA_CANCELAR * 3600000).toISOString();

export async function cancelar(formData) {
  const token = z.uuid().safeParse(formData.get('token'));
  if (!token.success) redirect('/');
  const { data } = await clienteAdmin().from('citas').update({ estado: 'cancelada' })
    .eq('token_gestion', token.data).eq('estado', 'confirmada').gt('inicio', tope()).select('id');
  if (!data?.length) volver(`/cita/${token.data}`, 'error', 'Esta cita ya empezó o ya no está activa, así que no se puede cancelar en línea');
  avisarBarbero(data[0].id, 'Cita cancelada');
  redirect(`/cita/${token.data}`);
}

export async function reprogramar(formData) {
  const token = z.uuid().safeParse(formData.get('token'));
  if (!token.success) redirect('/');
  const ruta = `/cita/${token.data}`;
  const inicio = new Date(String(formData.get('inicio')));
  if (Number.isNaN(inicio.getTime())) volver(ruta, 'error', 'Elige una hora');
  const cita = await citaPorToken(token.data);
  if (!cita?.cambiable) volver(ruta, 'error', 'Esta cita ya empezó o ya no está activa, así que no se puede cambiar');

  let libres; let fallo;
  try { libres = await horasParaMover(cita, fechaBogota(inicio)); } catch (e) { fallo = e.message; }
  if (fallo) volver(ruta, 'error', fallo);
  if (!libres.some((h) => h.getTime() === inicio.getTime())) volver(ruta, 'error', 'Esa hora ya no está disponible');

  const duracion = new Date(cita.fin) - new Date(cita.inicio);
  const { data, error } = await clienteAdmin().from('citas')
    .update({ inicio: inicio.toISOString(), fin: new Date(inicio.getTime() + duracion).toISOString() })
    .eq('id', cita.id).eq('estado', 'confirmada').gt('inicio', tope()).select('id');
  if (error || !data?.length) volver(ruta, 'error', error?.code === '23P01' ? 'Esa hora ya fue tomada, elige otra' : 'No se pudo reprogramar');
  avisarBarbero(cita.id, 'Cita reprogramada');
  volver(ruta, 'ok', 'Cita reprogramada');
}
