import Link from 'next/link';
import { notFound } from 'next/navigation';
import { clienteAdmin } from '@/lib/supabase/admin';
import { Aviso } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { fechaBogota, hora, diaCorto } from '@/lib/tiempo';
import { pesos, HORAS_PARA_CANCELAR } from '@/lib/reglas';
import { cancelar } from './acciones';

export const metadata = { title: 'Tu cita · BarberGo', robots: { index: false } };

export default async function Cita({ params, searchParams }) {
  const { token } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const { data: c } = await clienteAdmin().from('citas')
    .select('inicio, estado, precio, servicios(nombre), equipo(nombre_publico), barberias(nombre, slug)')
    .eq('token_gestion', token).maybeSingle();
  if (!c) notFound();

  return (
    <div className="card mx-auto my-8 w-[calc(100%-2rem)] max-w-md space-y-3">
      <Aviso error={error && `Solo puedes cancelar hasta ${HORAS_PARA_CANCELAR} horas antes. Llama a la barbería.`} />
      <h1 className="text-2xl font-bold">{c.estado === 'cancelada' ? 'Cita cancelada' : 'Tu cita'}</h1>
      <p>{c.barberias.nombre}</p>
      <p>{diaCorto(fechaBogota(new Date(c.inicio)))} · {hora(c.inicio)}</p>
      <p>{c.servicios.nombre} con {c.equipo.nombre_publico} · {pesos(c.precio)}</p>
      {c.estado === 'confirmada' && (<>
        <p className="text-sm text-suave">Guarda este link para cancelar. Para reprogramar, cancela y reserva de nuevo.</p>
        <form action={cancelar}><input type="hidden" name="token" value={token} /><Enviar className="btn-2">Cancelar cita</Enviar></form>
      </>)}
      <Link className="underline" href={`/b/${c.barberias.slug}`}>Reservar otro turno</Link>
    </div>
  );
}
