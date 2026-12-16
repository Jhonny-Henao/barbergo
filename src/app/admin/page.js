import { todasLasFilas } from '@/lib/consultas';
import { Banknote, CalendarDays, TrendingUp, UserX } from 'lucide-react';
import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Dato, Seccion, Barras, Vacio, Estado } from '@/components/ui';
import { Copiar } from '@/components/cliente';
import { pesos, comision, diasParaVencer } from '@/lib/reglas';
import { textoSuscripcion } from '@/lib/vencimiento';
import { fechaBogota, aInstante, sumarDias, hora, diaCorto } from '@/lib/tiempo';

export default async function Admin({ searchParams }) {
  const { db, barberiaId, miembro, susc, estado } = await exigirAdmin();
  const { error } = await searchParams;
  const hoy = fechaBogota();
  const inicioMes = `${hoy.slice(0, 7)}-01`;
  const hace13 = sumarDias(hoy, -13);
  const [citas, { data: gastos }, { data: proximas }] = await Promise.all([
    todasLasFilas((a, b) => db.from('citas').select('estado, precio, comision_pct, inicio, equipo(nombre_publico)').eq('barberia_id', barberiaId)
      .gte('inicio', aInstante(inicioMes < hace13 ? inicioMes : hace13, '00:00').toISOString())
      .lt('inicio', aInstante(sumarDias(hoy, 1), '00:00').toISOString())
      .order('inicio').order('id').range(a, b)),
    db.from('gastos').select('monto').eq('barberia_id', barberiaId).gte('fecha', inicioMes).lte('fecha', hoy),
    db.from('citas').select('id, inicio, estado, clientes(nombre), servicios(nombre), equipo(nombre_publico)')
      .eq('barberia_id', barberiaId).eq('estado', 'confirmada').gte('inicio', new Date().toISOString()).order('inicio').limit(6),
  ]);
  const todas = citas.map((c) => ({ ...c, fecha: fechaBogota(new Date(c.inicio)) }));
  const mes = todas.filter((c) => c.fecha >= inicioMes);
  const hechas = mes.filter((c) => c.estado === 'completada');
  const deHoy = todas.filter((c) => c.fecha === hoy);
  const suma = (l, f = (c) => c.precio) => l.reduce((t, c) => t + f(c), 0);
  const neto = suma(hechas) - suma(hechas, comision) - suma(gastos ?? [], (g) => g.monto);
  const dias = Array.from({ length: 14 }, (_, i) => sumarDias(hace13, i)).map((d) => ({
    etiqueta: d.slice(8), detalle: diaCorto(d), valor: suma(todas.filter((c) => c.fecha === d && c.estado === 'completada')) }));
  const porBarbero = Object.entries(Object.groupBy(hechas, (c) => c.equipo.nombre_publico))
    .map(([nombre, l]) => ({ nombre, n: l.length, total: suma(l), comision: suma(l, comision) })).sort((a, b) => b.total - a.total);

  return (
    <>
      <Titulo detalle={diaCorto(hoy)} accion={<Copiar ruta={`/b/${miembro.barberias.slug}`} />}>Resumen</Titulo>
      <Aviso error={error} />
      {estado !== 'activa' && (
        <p className="mb-4 rounded-lg border border-alerta/40 bg-alerta/10 p-3 text-sm text-alerta">
          {textoSuscripcion(estado, diasParaVencer(susc, hoy), susc?.vence_el, susc?.dias_gracia)} Comunícate con BarberGo para renovar.
        </p>
      )}
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Dato titulo="Ingresos hoy" valor={pesos(suma(deHoy.filter((c) => c.estado === 'completada')))} icono={Banknote} />
        <Dato titulo="Ingresos del mes" valor={pesos(suma(hechas))} nota={`Ganancia neta: ${pesos(neto)}`} icono={TrendingUp} />
        <Dato titulo="Citas hoy" valor={deHoy.filter((c) => c.estado !== 'cancelada').length} icono={CalendarDays} />
        <Dato titulo="No asistieron (mes)" valor={mes.filter((c) => c.estado === 'no_asistio').length} icono={UserX} />
      </div>
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Seccion titulo="Ingresos de los últimos 14 días" className="lg:col-span-2"><Barras datos={dias} formato={pesos} /></Seccion>
        <Seccion titulo="Próximas citas">
          {!proximas?.length ? <Vacio>No hay citas pendientes. Comparte tu link de reserva.</Vacio> : (
            <ul className="space-y-3">
              {proximas.map((c) => (
                <li key={c.id} className="flex justify-between gap-3 text-sm">
                  <div className="min-w-0"><p className="truncate font-semibold">{c.clientes?.nombre}</p><p className="truncate text-suave">{c.servicios?.nombre} con {c.equipo?.nombre_publico}</p></div>
                  <div className="shrink-0 text-right"><p className="font-semibold text-acento">{hora(c.inicio)}</p><p className="text-suave">{diaCorto(fechaBogota(new Date(c.inicio)))}</p></div>
                </li>
              ))}
            </ul>
          )}
        </Seccion>
      </div>
      <Seccion titulo="Rendimiento por barbero (mes)" sinRelleno>
        {porBarbero.length === 0 ? <div className="p-5"><Vacio>Cuando marques citas como cobradas aparecerán aquí.</Vacio></div> : (
          <table className="tabla"><thead><tr><th>Barbero</th><th>Servicios</th><th>Ingresos</th><th>Comisión</th></tr></thead>
            <tbody>{porBarbero.map((b) => <tr key={b.nombre}><td className="font-semibold">{b.nombre}</td><td>{b.n}</td><td>{pesos(b.total)}</td><td>{pesos(b.comision)}</td></tr>)}</tbody>
          </table>
        )}
      </Seccion>
    </>
  );
}
