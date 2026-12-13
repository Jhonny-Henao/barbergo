import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { guardarServicio } from './acciones';

function Formulario({ s, barberos, asignados }) {
  return (
    <form action={guardarServicio} className="card mb-3 grid gap-4 sm:grid-cols-3">
      <input type="hidden" name="id" value={s?.id ?? ''} />
      <Campo etiqueta="Servicio" name="nombre" defaultValue={s?.nombre} />
      <Campo etiqueta="Minutos" name="duracion" type="number" defaultValue={s?.duracion_min ?? 40} />
      <Campo etiqueta="Precio" name="precio" type="number" defaultValue={s?.precio} />
      <div className="flex flex-wrap gap-3 sm:col-span-3">
        {barberos.map((b) => (
          <label key={b.id} className="flex items-center gap-1">
            <input type="checkbox" name="barberos" value={b.id} defaultChecked={!s || asignados.has(`${b.id}:${s.id}`)} /> {b.nombre_publico}
          </label>
        ))}
        {s && <label className="flex items-center gap-1"><input type="checkbox" name="activo" defaultChecked={s.activo} /> Activo</label>}
      </div>
      <Enviar className={`${s ? 'btn-2' : 'btn'} sm:col-span-3`}>{s ? 'Guardar cambios' : 'Crear servicio'}</Enviar>
    </form>
  );
}

export default async function Servicios({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { error, ok } = await searchParams;
  const [{ data: servicios }, { data: barberos }, { data: cruces }] = await Promise.all([
    db.from('servicios').select('*').eq('barberia_id', barberiaId).order('nombre'),
    db.from('equipo').select('id, nombre_publico').eq('barberia_id', barberiaId).eq('activo', true).eq('atiende_clientes', true),
    db.from('equipo_servicios').select('equipo_id, servicio_id').eq('barberia_id', barberiaId),
  ]);
  const asignados = new Set(cruces?.map((c) => `${c.equipo_id}:${c.servicio_id}`));

  return (
    <>
      <Titulo detalle="Precio, duración y quién hace cada uno">Servicios</Titulo>
      <Aviso error={error} ok={ok} />
      {servicios?.map((s) => <Formulario key={s.id} s={s} barberos={barberos ?? []} asignados={asignados} />)}
      <h2 className="mb-3 mt-6 font-semibold">Nuevo servicio</h2>
      <Formulario barberos={barberos ?? []} asignados={asignados} />
    </>
  );
}
