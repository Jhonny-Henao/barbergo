import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { Scissors } from 'lucide-react';
import { Aviso, Campo } from '@/components/ui';
import { BotonTema, Enviar, CargandoEnlace } from '@/components/cliente';
import { barberiaPublica, horasDisponibles } from '@/lib/reservas';
import { pesos, DIAS_MAXIMOS } from '@/lib/reglas';
import { fechaBogota, sumarDias, hora, diaCorto, esFecha } from '@/lib/tiempo';
import { Captcha } from '@/components/Captcha';
import { reservar, olvidarme } from './acciones';

function Opcion({ activa, children, ...sel }) {
  return <Link href={`?${new URLSearchParams(sel)}`} scroll={false} className={`chip ${activa ? 'chip-on' : ''}`}>{children}<CargandoEnlace /></Link>;
}

export default async function Reserva({ params, searchParams }) {
  const { slug } = await params;
  const q = await searchParams;
  const b = await barberiaPublica(slug);
  if (!b) notFound();
  if (!b.abierta) return <p className="card mt-10">{b.nombre} no está recibiendo reservas en línea por ahora.</p>;

  const barbero = b.barberos.find((x) => x.id === q.barbero);
  const hace = new Set(b.cruces.filter((c) => c.equipo_id === barbero?.id).map((c) => c.servicio_id));
  const servicio = b.servicios.find((x) => x.id === q.servicio && hace.has(x.id));
  const hoy = fechaBogota();
  const fecha = esFecha(q.fecha) && q.fecha >= hoy && q.fecha <= sumarDias(hoy, DIAS_MAXIMOS) ? q.fecha : null;
  const horas = barbero && servicio && fecha
    ? await horasDisponibles({ barberiaId: b.id, barberoId: barbero.id, duracion: servicio.duracion_min, fecha }) : [];

  let guardado = {};
  try { guardado = JSON.parse((await cookies()).get('bg_cliente')?.value ?? '{}'); } catch { /* cookie dañada */ }

  return (
    <div className="mx-auto max-w-md p-4 pb-12">
      <div className="franja mb-5 h-2 rounded-full" />
      <header className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-acento text-sobre-acento"><Scissors size={22} /></span>
        <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-bold">{b.nombre}</h1><p className="text-sm text-suave">{b.direccion ?? 'Reserva tu turno'}</p></div>
        <BotonTema />
      </header>
      <Aviso error={q.error} />

      <h2 className="mb-2 mt-6 font-semibold">1. Elige tu barbero</h2>
      <div className="flex flex-wrap gap-2">
        {b.barberos.map((x) => <Opcion key={x.id} activa={x.id === barbero?.id} barbero={x.id}>{x.nombre_publico}</Opcion>)}
      </div>

      {barbero && (<>
        <h2 className="mb-2 mt-6 font-semibold">2. Servicio</h2>
        <div className="flex flex-col gap-2">
          {b.servicios.filter((s) => hace.has(s.id)).map((s) => (
            <Opcion key={s.id} activa={s.id === servicio?.id} barbero={barbero.id} servicio={s.id}>{s.nombre} · {s.duracion_min} min · {pesos(s.precio)}</Opcion>
          ))}
        </div>
      </>)}

      {servicio && (<>
        <h2 className="mb-2 mt-6 font-semibold">3. Día</h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {Array.from({ length: 14 }, (_, i) => sumarDias(hoy, i)).map((d) => (
            <span key={d} className="shrink-0"><Opcion activa={d === fecha} barbero={barbero.id} servicio={servicio.id} fecha={d}>{diaCorto(d)}</Opcion></span>
          ))}
        </div>
      </>)}

      {servicio && fecha && (
        horas.length === 0 ? <p className="mt-3">No quedan horas ese día. Prueba otro.</p> : (
          <form action={reservar} className="space-y-3">
            <h2 className="mb-2 mt-6 font-semibold">4. Hora</h2>
            <div className="grid grid-cols-3 gap-2">
              {horas.map((h) => (
                <label key={h.toISOString()} className="chip flex items-center gap-1 has-checked:border-acento has-checked:bg-acento-tinte">
                  <input type="radio" name="inicio" value={h.toISOString()} required /> {hora(h)}
                </label>
              ))}
            </div>
            <h2 className="mb-2 mt-6 font-semibold">5. Tus datos</h2>
            {Object.entries({ slug, barbero: barbero.id, servicio: servicio.id, fecha }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <Campo etiqueta="Nombre" name="nombre" defaultValue={guardado.nombre} autoComplete="name" />
            <Campo etiqueta="Celular" name="celular" inputMode="tel" defaultValue={guardado.celular} autoComplete="tel" />
            <label className="flex items-start gap-2 font-normal"><input type="checkbox" name="acepto" required /> Autorizo el uso de mi nombre y celular para gestionar mi cita (Ley 1581 de 2012). <a href="/privacidad" target="_blank" className="underline">Ver política</a></label>
            {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && <Captcha clave={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />}
            <Enviar className="btn w-full">Reservar</Enviar>
          </form>
        )
      )}
      {guardado.nombre && (
        <form action={olvidarme} className="mt-4"><input type="hidden" name="slug" value={slug} /><button className="text-sm underline">No soy {guardado.nombre}</button></form>
      )}
    </div>
  );
}
