import { redirect } from 'next/navigation';

/** Vuelve a la página con un mensaje. */
export function volver(ruta, tipo, texto) {
  const union = ruta.includes('?') ? '&' : '?';
  redirect(`${ruta}${union}${tipo}=${encodeURIComponent(texto)}`);
}

/** Valida un FormData con un esquema de zod; si falla, vuelve con el primer error. */
export function validar(esquema, formData, ruta) {
  const r = esquema.safeParse(Object.fromEntries(formData));
  if (!r.success) volver(ruta, 'error', r.error.issues[0].message);
  return r.data;
}
