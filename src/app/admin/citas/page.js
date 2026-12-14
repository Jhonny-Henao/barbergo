import Form from 'next/form';
import { Enviar } from '@/components/cliente';
import Link from 'next/link';
import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso } from '@/components/ui';
import { ListaCitas } from '@/components/ListaCitas';
import { citasDelDia } from '@/lib/citas';
import { fechaBogota, esFecha } from '@/lib/tiempo';
import { pasarCita } from './acciones';

export default async function Citas({ searchParams }) {
  const { db, barberiaId, miembro } = await exigirAdmin();
  const { fecha: f, error, ok } = await searchParams;
  const fecha = esFecha(f) ? f : fechaBogota();
  const [citas, { data: barberos }] = await Promise.all([
    citasDelDia(db, barberiaId, fecha),
    db.from('equipo').select('id, nombre_publico').eq('barberia_id', barberiaId).eq('activo', true).eq('atiende_clientes', true).order('nombre_publico'),
  ]);
  return (
    <>
      <Titulo detalle="Todo el equipo" accion={<Link className="btn" href={`/b/${miembro.barberias.slug}`} target="_blank">Agendar cita</Link>}>Citas</Titulo>
      <Aviso error={error} ok={ok} />
      <Form action="" className="mb-4 flex max-w-xs gap-2"><input type="date" name="fecha" defaultValue={fecha} aria-label="Fecha" /><Enviar className="btn-2">Ver</Enviar></Form>
      <ListaCitas citas={citas} ruta={`/admin/citas?fecha=${fecha}`} conBarbero barberos={barberos} pasar={pasarCita} fecha={fecha} />
      <a className="btn-2 mt-4" href={`/admin/citas/reporte?mes=${fecha.slice(0, 7)}`} download>Descargar el mes en Excel (CSV)</a>
    </>
  );
}
