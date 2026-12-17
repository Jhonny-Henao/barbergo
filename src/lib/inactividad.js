// Cierre de sesión por inactividad. Sin dependencias del servidor: lo usan proxy.js, las acciones, el navegador y las pruebas.
export const LIMITE_MS = 60 * 60 * 1000;          // 1 hora sin actividad
export const COOKIE_ACTIVIDAD = 'bg_actividad';   // marca de la última actividad (la pone el servidor)
export const REFRESCO_MS = 30 * 1000;             // no reescribir la marca más seguido que esto
export const MENSAJE_INACTIVIDAD = 'Cerramos tu sesión por inactividad. Ingresa de nuevo.';

/** ¿Ya pasó el límite desde la última actividad? Sin marca válida no se expira (se estrena una). */
export function sesionExpirada(ultima, ahora = Date.now(), limite = LIMITE_MS) {
  const t = Number(ultima);
  return Number.isFinite(t) && t > 0 && ahora - t > limite;
}

/** ¿Hay que reescribir la marca? Sí si no existe o ya tiene más de REFRESCO_MS. */
export function debeRefrescar(ultima, ahora = Date.now()) {
  const t = Number(ultima);
  return !Number.isFinite(t) || t <= 0 || ahora - t > REFRESCO_MS;
}

/** Cookies de acceso de Supabase (sb-<proyecto>-auth-token, a veces en pedazos .0 .1). */
export const esCookieDeSesion = (nombre) => /^sb-.+-auth-token(\.\d+)?$/.test(nombre);

export const opcionesMarca = (produccion) => ({
  httpOnly: true, sameSite: 'lax', secure: produccion, path: '/', maxAge: 60 * 60 * 24 * 30,
});
