import 'server-only';
import { cookies } from 'next/headers';

// El celular recuerda quién es y qué citas hizo. Solo se muestran las citas reservadas DESDE ese
// dispositivo: así, escribir el número de otra persona no deja ver sus citas.
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const opciones = () => ({ httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 365, path: '/' });

export async function leerDispositivo() {
  const store = await cookies();
  let cliente = null;
  try {
    const c = JSON.parse(store.get('bg_cliente')?.value ?? 'null');
    if (typeof c?.nombre === 'string' && typeof c?.celular === 'string') cliente = c;
  } catch { /* cookie dañada */ }
  const tokens = (store.get('bg_citas')?.value ?? '').split('.').filter((t) => UUID.test(t));
  return { cliente, tokens };
}

export async function recordar({ nombre, celular, token }) {
  const { tokens } = await leerDispositivo();
  const store = await cookies();
  store.set('bg_cliente', JSON.stringify({ nombre, celular }), opciones());
  store.set('bg_citas', [token, ...tokens.filter((t) => t !== token)].slice(0, 30).join('.'), opciones());
}

export async function olvidar() {
  const store = await cookies();
  store.delete('bg_cliente');
  store.delete('bg_citas');
}
