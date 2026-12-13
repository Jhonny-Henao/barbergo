import Link from 'next/link';
import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso } from '@/components/ui';
import { ListaCitas } from '@/components/ListaCitas';
import { citasDelDia } from '@/lib/citas';
import { fechaBogota, esFecha } from '@/lib/tiempo';

export default async function Citas({ searchParams }) {
  const { db, barberiaId, miembro } = await exigirAdmin();
  const { fecha: f, error, ok } = await searchParams;
  const fecha = esFecha(f) ? f : fechaBogota();
  const citas = await citasDelDia(db, barberiaId, fecha);
  return (
    <>
      <Titulo detalle="Todo el equipo" accion={<Link className="btn" href={`/b/${miembro.barberias.slug}`} target="_blank">Agendar cita</Link>}>Citas</Titulo>
      <Aviso error={error} ok={ok} />
      <form className="mb-4 flex max-w-xs gap-2"><input type="date" name="fecha" defaultValue={fecha} aria-label="Fecha" /><button className="btn-2">Ver</button></form>
      <ListaCitas citas={citas} ruta={`/admin/citas?fecha=${fecha}`} conBarbero />
    </>
  );
}
