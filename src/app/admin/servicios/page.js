import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { guardarServicio } from './acciones';

function Formulario({ s, barberos, asignados, precios }) {
  return (
    <form action={guardarServicio} className="card mb-3 grid gap-4 sm:grid-cols-3">
      <input type="hidden" name="id" value={s?.id ?? ''} />
      <Campo etiqueta="Servicio" name="nombre" defaultValue={s?.nombre} />
      <Campo etiqueta="Minutos" name="duracion" type="number" defaultValue={s?.duracion_min ?? 40} />
      <Campo etiqueta="Precio" name="precio" type="number" defaultValue={s?.precio} />
      <div className="sm:col-span-3">
        <p className="mb-2 text-sm text-suave">Quién lo hace. Si un barbero cobra distinto, escribe su precio; si lo dejas vacío, cobra el precio general.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {barberos.map((b) => (
            <li key={b.id} className="flex items-center gap-3 rounded-lg border border-borde px-3 py-2">
              <label className="flex min-w-0 flex-1 items-center gap-2">
                <input type="checkbox" name="barberos" value={b.id} defaultChecked={!s || asignados.has(`${b.id}:${s.id}`)} />
                <span className="truncate">{b.nombre_publico}</span>
              </label>
              <input name={`precio_${b.id}`} type="number" min="0" inputMode="numeric" aria-label={`Precio de ${b.nombre_publico}`}
                placeholder="Precio general" defaultValue={s ? precios.get(`${b.id}:${s.id}`) ?? '' : ''} className="!w-32" />
            </li>
          ))}
        </ul>
        {s && <label className="mt-3 flex items-center gap-1"><input type="checkbox" name="activo" defaultChecked={s.activo} /> Activo</label>}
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
    db.from('equipo_servicios').select('equipo_id, servicio_id, precio').eq('barberia_id', barberiaId),
  ]);
  const asignados = new Set(cruces?.map((c) => `${c.equipo_id}:${c.servicio_id}`));
  const precios = new Map((cruces ?? []).filter((c) => c.precio !== null).map((c) => [`${c.equipo_id}:${c.servicio_id}`, c.precio]));

  return (
    <>
      <Titulo detalle="Precio, duración y quién hace cada uno; cada barbero puede tener su propio precio">Servicios</Titulo>
      <Aviso error={error} ok={ok} />
      {servicios?.map((s) => <Formulario key={s.id} s={s} barberos={barberos ?? []} asignados={asignados} precios={precios} />)}
      <h2 className="mb-3 mt-6 font-semibold">Nuevo servicio</h2>
      <Formulario barberos={barberos ?? []} asignados={asignados} precios={precios} />
    </>
  );
}
