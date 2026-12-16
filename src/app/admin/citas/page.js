import { exigirAdmin } from '@/lib/sesion';
import { citasDelDia, citasPagina, leerFiltros } from '@/lib/citas';
import { fechaBogota } from '@/lib/tiempo';
import { VistaCitas } from './VistaCitas';

export default async function Citas({ searchParams }) {
  const { db, barberiaId, miembro } = await exigirAdmin();
  const params = await searchParams;
  const f = leerFiltros(params, fechaBogota());

  // Solo se pide lo que se va a mostrar: las del día elegido, o una página de 20 o 50.
  const [lista, { data: equipo }] = await Promise.all([
    f.vista === 'todas' ? citasPagina(db, barberiaId, f) : citasDelDia(db, barberiaId, f.fecha, f.barbero || undefined).then((citas) => ({ citas })),
    db.from('equipo').select('id, nombre_publico, activo').eq('barberia_id', barberiaId).eq('atiende_clientes', true).order('nombre_publico'),
  ]);
  return <VistaCitas f={f} lista={lista} equipo={equipo} slug={miembro.barberias.slug} error={params.error} ok={params.ok} />;
}
