import { exigirAdmin } from '@/lib/sesion';
import { aCSV } from '@/lib/csv';
import { aInstante, fechaBogota, hora } from '@/lib/tiempo';
import { comision } from '@/lib/reglas';

export async function GET(request) {
  const { db, barberiaId } = await exigirAdmin();
  const m = new URL(request.url).searchParams.get('mes') ?? '';
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : fechaBogota().slice(0, 7);
  const [a, n] = mes.split('-').map(Number);
  const siguiente = new Date(Date.UTC(a, n, 1)).toISOString().slice(0, 10);

  const filas = [];
  // Supabase entrega máximo 1000 filas por consulta: se pide por páginas.
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await db.from('citas')
      .select('inicio, estado, precio, comision_pct, propina, pago, clientes(nombre, telefono), servicios(nombre), equipo(nombre_publico)')
      .eq('barberia_id', barberiaId)
      .gte('inicio', aInstante(`${mes}-01`, '00:00').toISOString())
      .lt('inicio', aInstante(siguiente, '00:00').toISOString())
      .order('inicio').order('id').range(desde, desde + 999);
    if (error) return new Response('No se pudo generar el reporte', { status: 500 });
    filas.push(...data);
    if (data.length < 1000) break;
  }

  const csv = aCSV([
    ['Fecha', 'Hora', 'Cliente', 'Celular', 'Barbero', 'Servicio', 'Estado', 'Precio', 'Comisión', 'Propina', 'Pago'],
    ...filas.map((c) => [fechaBogota(new Date(c.inicio)), hora(c.inicio), c.clientes?.nombre, c.clientes?.telefono?.replace(/^\+57/, ''),
      c.equipo?.nombre_publico, c.servicios?.nombre, c.estado, c.precio,
      c.estado === 'completada' ? comision(c) : 0, c.propina, c.pago]),
  ]);
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="citas-${mes}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
