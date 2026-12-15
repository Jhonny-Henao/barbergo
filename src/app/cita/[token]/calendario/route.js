import { citaPorToken } from '@/lib/reprogramar';
import { evento } from '@/lib/ics';

export async function GET(request, { params }) {
  const { token } = await params;
  const c = await citaPorToken(token);
  if (!c || c.estado !== 'confirmada') return new Response('No encontrada', { status: 404 });
  const ics = evento({
    id: c.id, inicio: c.inicio, fin: c.fin,
    titulo: `${c.servicios.nombre} en ${c.barberias.nombre}`,
    detalle: `Con ${c.equipo.nombre_publico}`,
    lugar: c.barberias.direccion ?? c.barberias.nombre,
  });
  return new Response(ics, {
    headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'attachment; filename="cita.ics"', 'cache-control': 'no-store' },
  });
}
