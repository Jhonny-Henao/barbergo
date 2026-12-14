import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Aviso } from '@/components/ui';
import { Enviar, CargandoEnlace } from '@/components/cliente';
import { citaPorToken, horasParaMover } from '@/lib/reprogramar';
import { fechaBogota, sumarDias, hora, diaCorto, esFecha } from '@/lib/tiempo';
import { pesos, DIAS_MAXIMOS } from '@/lib/reglas';
import { cancelar, reprogramar } from './acciones';

export const metadata = { title: 'Tu cita · BarberGo', robots: { index: false } };

export default async function Cita({ params, searchParams }) {
  const { token } = await params;
  const { error, ok, cambiar, fecha: f } = await searchParams;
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

  return (
    <div className="card mx-auto my-8 w-[calc(100%-2rem)] max-w-md space-y-3">
      <Aviso error={error ?? fallo} ok={ok} />
      <h1 className="text-2xl font-bold">{c.estado === 'cancelada' ? 'Cita cancelada' : 'Tu cita'}</h1>
      <p>{c.barberias.nombre}</p>
      <p>{diaCorto(fechaBogota(new Date(c.inicio)))}, {hora(c.inicio)}</p>
      <p>{c.servicios.nombre} con {c.equipo.nombre_publico}, {pesos(c.precio)}</p>

      {c.cambiable && !moviendo && (<>
        <p className="text-sm text-suave">Guarda este link para cambiar o cancelar tu cita.</p>
        <div className="flex flex-wrap gap-2">
          <Link className="btn" href="?cambiar=1">Reprogramar<CargandoEnlace /></Link>
          <form action={cancelar}><input type="hidden" name="token" value={token} /><Enviar className="btn-2">Cancelar cita</Enviar></form>
        </div>
      </>)}

      {moviendo && (<>
        <h2 className="pt-2 font-semibold">Elige el nuevo día</h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {Array.from({ length: 14 }, (_, i) => sumarDias(hoy, i)).map((d) => (
            <Link key={d} href={`?cambiar=1&fecha=${d}`} scroll={false} className={`chip shrink-0 ${d === fecha ? 'chip-on' : ''}`}>{diaCorto(d)}<CargandoEnlace /></Link>
          ))}
        </div>
        {fecha && !fallo && (horas.length === 0 ? <p>No quedan horas ese día. Prueba otro.</p> : (
          <form action={reprogramar} className="space-y-3">
            <input type="hidden" name="token" value={token} />
            <div className="grid grid-cols-3 gap-2">
              {horas.map((h) => (
                <label key={h.toISOString()} className="chip flex items-center gap-1 has-checked:border-acento has-checked:bg-acento-tinte">
                  <input type="radio" name="inicio" value={h.toISOString()} required /> {hora(h)}
                </label>
              ))}
            </div>
            <Enviar className="btn w-full">Cambiar mi cita</Enviar>
          </form>
        ))}
        <Link className="inline-block text-sm underline" href={`/cita/${token}`}>Dejarla como está</Link>
      </>)}

      {c.estado === 'confirmada' && !c.cambiable && <p className="text-sm text-suave">Ya no se puede cambiar en línea. Llama a la barbería.</p>}
      <p><Link className="underline" href={`/b/${c.barberias.slug}`}>Reservar otro turno</Link></p>
    </div>
  );
}
