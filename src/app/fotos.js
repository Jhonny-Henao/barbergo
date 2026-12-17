'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { exigirAdmin, exigirBarbero } from '@/lib/sesion';
import { clienteAdmin } from '@/lib/supabase/admin';
import { guardarFoto } from '@/lib/fotos';

async function cambiarFoto(barberiaId, equipoId, archivo) {
  const db = clienteAdmin();
  const { data: m } = await db.from('equipo').select('id, foto_url').eq('id', equipoId).eq('barberia_id', barberiaId).maybeSingle();
  if (!m) return { error: 'No autorizado' };
  try {
    const url = await guardarFoto(archivo, barberiaId, m.id, m.foto_url);
    const { error } = await db.from('equipo').update({ foto_url: url }).eq('id', m.id);
    if (error) return { error: 'No se pudo guardar la foto' };
  } catch (e) { return { error: e.message }; }
  revalidatePath('/', 'layout');
  return {};
}

export async function subirFotoBarbero(formData) {
  const { barberiaId } = await exigirAdmin({ escribir: true });
  const id = z.uuid().safeParse(formData.get('id'));
  if (!id.success) return { error: 'No autorizado' };
  return cambiarFoto(barberiaId, id.data, formData.get('foto'));
}

export async function subirMiFoto(formData) {
  const { barberiaId, miembro } = await exigirBarbero({ escribir: true });
  return cambiarFoto(barberiaId, miembro.id, formData.get('foto'));
}

export async function subirLogo(formData) {
  const { barberiaId } = await exigirAdmin({ escribir: true });
  const db = clienteAdmin();
  const { data: b } = await db.from('barberias').select('logo_url').eq('id', barberiaId).single();
  try {
    const url = await guardarFoto(formData.get('foto'), barberiaId, 'logo', b?.logo_url);
    const { error } = await db.from('barberias').update({ logo_url: url }).eq('id', barberiaId);
    if (error) return { error: 'No se pudo guardar el logo' };
  } catch (e) { return { error: e.message }; }
  revalidatePath('/', 'layout');
  return {};
}
