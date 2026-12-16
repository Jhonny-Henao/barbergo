import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarPlus, CircleCheck, MapPin } from 'lucide-react';
import { Aviso } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { Enviar, CargandoEnlace } from '@/components/cliente';
import { citaPorToken, horasParaMover } from '@/lib/reprogramar';
import { fechaBogota, sumarDias, hora, diaCorto, esFecha } from '@/lib/tiempo';
import { pesos, DIAS_MAXIMOS } from '@/lib/reglas';
import { cancelar, reprogramar } from './acciones';

export const metadata = { title: 'Tu cita · BarberGo', robots: { index: false } };

export default async function Cita({ params, searchParams }) {
  const { token } = await params;
  const { error, ok, cambiar, nueva, fecha: f } = await searchParams;
  const c = await citaPorToken(token);
  if (!c) notFound();

  const hoy = fechaBogota();
  const fecha = esFecha(f) && f >= hoy && f <= sumarDias(hoy, DIAS_MAXIMOS) ? f : null;
  const moviendo = c.cambiable && cambiar === '1';
  let horas = []; let fallo;
  if (moviendo && fecha) {
    try { horas = (await horasParaMover(c, fecha)).filter((h) => h.getTime() !== new Date(c.inicio).getTime()); }
    catch (e) { fallo = e.message; }
  }
  const viva = c.estado === 'confirmada';
  const { direccion, nombre, slug } = c.barberias;

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <Aviso error={error ?? fallo} ok={ok} />
      <div className="text-center">
        {nueva && viva && <CircleCheck size={52} className="mx-auto mb-2 text-ok" />}
        <h1 className="titular text-3xl">{c.estado === 'cancelada' ? 'Cita cancelada' : nueva && viva ? 'Turno reservado' : 'Tu cita'}</h1>
      </div>

      <div className="tiquete mt-4 text-center">
        <Avatar nombre={c.equipo.nombre_publico} foto={c.equipo.foto_url} className="mx-auto h-24 w-24 rounded-full !text-3xl" />
        <p className="mt-2 font-bold">{c.equipo.nombre_publico}</p>
        {viva && <p className="text-sm text-suave">Te espera en {nombre}</p>}
        <div className="mt-4 border-t border-dashed border-borde pt-4">
          <p className="first-letter:uppercase">{diaCorto(fechaBogota(new Date(c.inicio)))}</p>
          <p className="titular text-5xl text-acento">{hora(c.inicio)}</p>
          <p className="mt-1 text-sm text-suave first-letter:uppercase">{c.servicios.nombre}, {pesos(c.precio)}</p>
        </div>
      </div>

      {viva && !moviendo && (<>
        <p className="mt-3 text-center text-sm text-suave">Llega 5 minutos antes.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a className="btn-2" href={`/cita/${token}/calendario`}><CalendarPlus size={16} />Al calendario</a>
          {direccion
            ? <a className="btn-2" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${nombre} ${direccion}`)}`}><MapPin size={16} />Cómo llegar</a>
            : <Link className="btn-2" href={`/b/${slug}`}>Mis citas</Link>}
        </div>
      </>)}

      {c.cambiable && !moviendo && (
        <div className="mt-2 space-y-2">
          <Link className="btn-2 w-full" href="?cambiar=1">Reprogramar<CargandoEnlace /></Link>
          <details className="text-center text-sm">
            <summary className="cursor-pointer py-2 text-suave">Cancelar cita</summary>
            <form action={cancelar}><input type="hidden" name="token" value={token} /><Enviar className="btn-2 w-full !text-mal">Sí, cancelar mi cita</Enviar></form>
          </details>
        </div>
      )}

      {moviendo && (<>
        <h2 className="titular mb-3 mt-5 text-2xl">Elige el nuevo día</h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {Array.from({ length: 14 }, (_, i) => sumarDias(hoy, i)).map((d) => (
            <Link key={d} href={`?cambiar=1&fecha=${d}`} scroll={false} className={`chip shrink-0 ${d === fecha ? 'chip-on' : ''}`}>{diaCorto(d)}<CargandoEnlace /></Link>
          ))}
        </div>
        {fecha && !fallo && (horas.length === 0 ? <p className="mt-3">No quedan horas ese día. Prueba otro.</p> : (
          <form action={reprogramar} className="mt-3 space-y-3">
            <input type="hidden" name="token" value={token} />
            <div className="grid grid-cols-3 gap-2">
              {horas.map((h) => (
                <label key={h.toISOString()} className="chip flex items-center gap-1 has-checked:border-acento has-checked:bg-acento-tinte">
                  <input type="radio" name="inicio" value={h.toISOString()} required /> {hora(h)}
                </label>
              ))}
            </div>
            <Enviar className="btn min-h-12 w-full">Cambiar mi cita</Enviar>
          </form>
        ))}
        <p className="mt-3 text-center"><Link className="text-sm underline" href={`/cita/${token}`}>Dejarla como está</Link></p>
      </>)}

      {viva && !c.cambiable && <p className="mt-3 text-center text-sm text-suave">Esta cita ya empezó, así que ya no se puede cambiar en línea. Si necesitas algo, escríbele a la barbería.</p>}
      <p className="mt-6 text-center"><Link className="underline" href={`/b/${slug}`}>{viva ? 'Volver a la barbería' : 'Reservar otro turno'}</Link></p>
    </div>
  );
}
