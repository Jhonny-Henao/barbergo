import { exigirAdmin } from '@/lib/sesion';
import { citasPagina, leerFiltros } from '@/lib/citas';
import { fechaBogota } from '@/lib/tiempo';
import { VistaCitas } from './VistaCitas';

export default async function Citas({ searchParams }) {
  const { db, barberiaId, miembro } = await exigirAdmin();
  const params = await searchParams;
  const f = leerFiltros(params, fechaBogota());

  const { data: equipo } = await db.from('equipo').select('id, nombre_publico, activo')
    .eq('barberia_id', barberiaId).eq('atiende_clientes', true).order('nombre_publico');
  // Por barbero siempre hay uno elegido: si no viene (o ya no existe), el primero de la lista.
  if (f.vista === 'barbero' && !(equipo ?? []).some((b) => b.id === f.barbero)) f.barbero = equipo?.[0]?.id ?? '';

  // Solo se pide lo que se va a mostrar: las del día elegido, o una página de 20 o 50.
  let lista;
  if (f.vista === 'dia') lista = await citasPagina(db, barberiaId, { ...f, barbero: '', estado: '', desde: f.fecha, hasta: f.fecha, orden: 'asc' });
  else if (f.vista === 'barbero') lista = f.barbero ? await citasPagina(db, barberiaId, { ...f, estado: '', desde: f.dia, hasta: f.dia }) : { citas: [], total: 0, pagina: 1, paginas: 1 };
  else lista = await citasPagina(db, barberiaId, f);
  return <VistaCitas f={f} lista={lista} equipo={equipo} slug={miembro.barberias.slug} error={params.error} ok={params.ok} />;
}
