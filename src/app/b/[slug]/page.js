import { notFound } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { BotonTema } from '@/components/cliente';
import { Avatar } from '@/components/Avatar';
import { barberiaPublica, misCitas } from '@/lib/reservas';
import { leerDispositivo } from '@/lib/dispositivo';
import { precioEfectivo } from '@/lib/reglas';
import { Reserva } from './Reserva';

export async function generateMetadata({ params }) {
  const b = await barberiaPublica((await params).slug);
  return { title: b ? `Reserva en ${b.nombre}` : 'BarberGo' };
}

export default async function Pagina({ params, searchParams }) {
  const { slug } = await params;
  const q = await searchParams;
  const b = await barberiaPublica(slug);
  if (!b) notFound();

  const { cliente, tokens } = await leerDispositivo();
  const citas = await misCitas(b.id, tokens);
  // Solo pasa al navegador lo que el cliente puede ver (nada de comisiones).
  const barberos = b.barberos.map((x) => ({
    id: x.id, nombre: x.nombre_publico, foto: x.foto_url,
    servicios: b.servicios.flatMap((s) => {
      const cruce = b.cruces.find((c) => c.equipo_id === x.id && c.servicio_id === s.id);
      return cruce ? [{ id: s.id, nombre: s.nombre, min: s.duracion_min, precio: precioEfectivo(s, cruce) }] : [];
    }),
  })).filter((x) => x.servicios.length);

  return (
    <div className="mx-auto max-w-lg px-4 pb-32 pt-4">
      <header className="flex items-center gap-4">
        <Avatar nombre={b.nombre} foto={b.logo_url} className="h-16 w-16 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h1 className="titular text-3xl leading-none">{b.nombre}</h1>
          {b.direccion && (
            <a className="mt-1.5 flex items-center gap-1 text-sm text-suave" target="_blank" rel="noreferrer"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.nombre} ${b.direccion}`)}`}>
              <MapPin size={14} className="shrink-0 text-acento" /><span className="truncate">{b.direccion}</span>
            </a>
          )}
        </div>
        <BotonTema />
      </header>
      <div className="franja mt-4 h-1.5 rounded-full" />

      {!b.abierta
        ? <p className="card mt-6">{b.nombre} no está recibiendo reservas en línea por ahora.</p>
        : <Reserva slug={slug} barberos={barberos} cliente={cliente} citas={citas} inicial={{ barbero: q.barbero, servicio: q.servicio }} claveCaptcha={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null} />}
    </div>
  );
}
