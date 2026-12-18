// Cierre de sesión por inactividad: OPCIONAL y apagado por defecto (los barberos no deben tener que volver a entrar).
// Para encenderlo, en Vercel agrega INACTIVIDAD_HORAS (por ejemplo 12) y vuelve a desplegar. Vacío o 0 = nunca se cierra solo.
// Sin dependencias del servidor: lo usan proxy.js, las acciones, el navegador y las pruebas.
export const COOKIE_ACTIVIDAD = 'bg_actividad';   // marca de la última actividad (la pone el servidor, solo si está encendido)
export const REFRESCO_MS = 30 * 1000;             // no reescribir la marca más seguido que esto
export const MENSAJE_INACTIVIDAD = 'Cerramos tu sesión por inactividad. Ingresa de nuevo.';

/** Horas configuradas -> milisegundos. 0 significa apagado. */
export function limiteInactividadMs(horas) {
  const h = Number(horas);
  return Number.isFinite(h) && h > 0 ? Math.round(h * 3_600_000) : 0;
}

/** ¿Ya pasó el límite desde la última actividad? Con el límite apagado (0) o sin marca válida, nunca expira. */
export function sesionExpirada(ultima, ahora = Date.now(), limite = 0) {
  const t = Number(ultima);
  return limite > 0 && Number.isFinite(t) && t > 0 && ahora - t > limite;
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
