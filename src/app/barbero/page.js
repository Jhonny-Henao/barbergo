import Form from 'next/form';
import { exigirBarbero } from '@/lib/sesion';
import { Banknote, TrendingUp, Wallet } from 'lucide-react';
import { Titulo, Aviso, Campo, Dato, Seccion, Estado, Vacio } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { ListaCitas } from '@/components/ListaCitas';
import { citasDelDia } from '@/lib/citas';
import { pesos, ganancia } from '@/lib/reglas';
import { fechaBogota, aInstante, esFecha } from '@/lib/tiempo';
import { clienteSinCita } from './acciones';
import { Avisos } from '@/components/Avisos';
import { pushListo } from '@/lib/push';

export default async function Barbero({ searchParams }) {
  const { db, barberiaId, miembro } = await exigirBarbero();
  const { fecha: f, error, ok } = await searchParams;
  const hoy = fechaBogota();
  const fecha = esFecha(f) ? f : hoy;
  const [citas, { data: mes }, { data: servicios }] = await Promise.all([
    citasDelDia(db, barberiaId, fecha, miembro.id),
    db.from('citas').select('inicio, precio, comision_pct, propina').eq('equipo_id', miembro.id).eq('estado', 'completada')
      .gte('inicio', aInstante(`${hoy.slice(0, 7)}-01`, '00:00').toISOString()),
    db.from('servicios').select('id, nombre').eq('barberia_id', barberiaId).eq('activo', true),
  ]);
  const total = (l) => l.reduce((t, c) => t + ganancia(c), 0);          // lo que gana el barbero: su comisión + propinas
  const cobrado = (l) => l.reduce((t, c) => t + c.precio, 0);           // el valor completo de los servicios
  const deHoy = (mes ?? []).filter((c) => fechaBogota(new Date(c.inicio)) === hoy);

  const { data: pagos } = await db.from('liquidaciones').select('id, desde, hasta, total, pagada_en')
    .eq('equipo_id', miembro.id).order('hasta', { ascending: false }).limit(6);

  return (
    <>
      <Titulo detalle={miembro.barberias.nombre}>Mi agenda</Titulo>
      <Aviso error={error} ok={ok} />
      <Avisos clave={pushListo() ? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY : null} />
      <div className="mb-4 grid grid-cols-2 gap-4">
        <Dato titulo="Cobrado hoy" valor={pesos(cobrado(deHoy))} nota={`${deHoy.length} ${deHoy.length === 1 ? 'servicio' : 'servicios'}, valor completo`} icono={Wallet} />
        <Dato titulo="Mi ganancia hoy" valor={pesos(total(deHoy))} nota="tu comisión y propinas" icono={Banknote} />
        <Dato titulo="Cobrado este mes" valor={pesos(cobrado(mes ?? []))} nota={`${mes?.length ?? 0} servicios`} icono={Wallet} />
        <Dato titulo="Mi ganancia del mes" valor={pesos(total(mes ?? []))} nota="tu comisión y propinas" icono={TrendingUp} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Form action="" className="mb-4 flex max-w-xs gap-2"><input type="date" name="fecha" defaultValue={fecha} aria-label="Fecha" /><Enviar className="btn-2">Ver</Enviar></Form>
          <ListaCitas citas={citas} ruta={`/barbero?fecha=${fecha}`} />
        </div>
        <div className="space-y-4">
          <Seccion titulo="Cliente sin cita">
            <form action={clienteSinCita} className="grid gap-3">
              <Campo etiqueta="Nombre" name="nombre" />
              <Campo etiqueta="Celular (opcional)" name="celular" inputMode="tel" required={false} />
              <label>Servicio<select name="servicio">{servicios?.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></label>
              <Enviar>Registrar cliente</Enviar>
            </form>
          </Seccion>
          <Seccion titulo="Mis liquidaciones">
            {!pagos?.length ? <Vacio>Aún no tienes liquidaciones.</Vacio> : pagos.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 border-b border-borde py-2 text-sm last:border-0">
                <div><p className="font-semibold">{pesos(p.total)}</p><p className="text-xs text-suave">{p.desde} a {p.hasta}</p></div>
                <Estado valor={p.pagada_en ? 'pagada' : 'pendiente'} />
              </div>
            ))}
          </Seccion>
        </div>
      </div>
    </>
  );
}
