// Parte del navegador de los avisos. Se usa desde la tarjeta de "Mi agenda" y desde AvisosAuto (todas las pantallas del panel).

// La llave pública viene en base64 para URL; el navegador la pide en bytes.
export const aBytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export const avisosSoportados = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Deja este dispositivo suscrito y registrado a nombre de quien tiene la sesión. Devuelve true si quedó activo.
 *  Con el permiso ya concedido no pide nada: si la suscripción se perdió, la crea otra vez sola. */
export async function sincronizarDispositivo(clave, guardar) {
  if (!clave || !avisosSoportados() || Notification.permission !== 'granted') return false;
  await navigator.serviceWorker.register('/sw.js');
  const registro = await navigator.serviceWorker.ready;           // espera a que el trabajador esté activo
  let suscripcion = await registro.pushManager.getSubscription();
  if (!suscripcion) {
    const opciones = { userVisibleOnly: true, applicationServerKey: aBytes(clave) };
    try { suscripcion = await registro.pushManager.subscribe(opciones); }
    catch { // quedó una suscripción hecha con otra llave: se reemplaza
      await (await registro.pushManager.getSubscription())?.unsubscribe();
      suscripcion = await registro.pushManager.subscribe(opciones);
    }
  }
  return guardar(suscripcion.toJSON());
}
