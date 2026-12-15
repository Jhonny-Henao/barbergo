const fecha = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
const texto = (t) => String(t ?? '').replace(/[\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** Un evento de calendario con recordatorio una hora antes. */
export const evento = ({ id, inicio, fin, titulo, detalle, lugar }) => [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BarberGo//ES', 'BEGIN:VEVENT',
  `UID:${id}@barbergo`, `DTSTAMP:${fecha(Date.now())}`, `DTSTART:${fecha(inicio)}`, `DTEND:${fecha(fin)}`,
  `SUMMARY:${texto(titulo)}`, `DESCRIPTION:${texto(detalle)}`, `LOCATION:${texto(lugar)}`,
  'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', `DESCRIPTION:${texto(titulo)}`, 'END:VALARM',
  'END:VEVENT', 'END:VCALENDAR', '',
].join('\r\n');
