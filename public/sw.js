// Solo avisos: no guarda páginas en caché, para que nunca se vean datos viejos.
self.addEventListener('push', (evento) => {
  let d = {};
  try { d = evento.data.json(); } catch { /* aviso sin datos */ }
  evento.waitUntil(self.registration.showNotification(d.titulo ?? 'BarberGo', {
    body: d.cuerpo, icon: '/icono-192.png', data: { url: d.url ?? '/barbero' },
  }));
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = new URL(evento.notification.data?.url ?? '/barbero', self.location.origin);
  if (destino.origin === self.location.origin) evento.waitUntil(self.clients.openWindow(destino.href));
});

// Si el navegador renueva la suscripción por su cuenta, se vuelve a registrar sola para no perder avisos.
self.addEventListener('pushsubscriptionchange', (evento) => {
  evento.waitUntil((async () => {
    try {
      const nueva = evento.newSubscription ?? await self.registration.pushManager.subscribe(evento.oldSubscription?.options ?? { userVisibleOnly: true });
      await fetch('/api/avisos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(nueva.toJSON()) });
    } catch { /* la próxima vez que abra la app se sincroniza */ }
  })());
});
