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
