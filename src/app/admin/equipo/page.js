import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Seccion } from '@/components/ui';
import { Enviar, CampoClave } from '@/components/cliente';
import { crearBarbero, actualizarBarbero } from './acciones';

export default async function Equipo({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { error, ok } = await searchParams;
  const { data } = await db.from('equipo').select('*').eq('barberia_id', barberiaId).order('nombre_publico');

  return (
    <>
      <Titulo detalle="Comisión, acceso y quién aparece en la reserva">Barberos</Titulo>
      <Aviso error={error} ok={ok} />
      {data?.map((m) => (
        <form key={m.id} action={actualizarBarbero} className="card mb-3 flex flex-wrap items-center gap-4">
          <input type="hidden" name="id" value={m.id} />
          <b className="w-full">{m.nombre_publico} {m.rol === 'admin' && '(admin)'}</b>
          <label className="flex items-center gap-2">Comisión % <input name="comision" type="number" min="0" max="100" defaultValue={m.comision_pct} className="!w-24" /></label>
          <label className="flex items-center gap-1"><input type="checkbox" name="activo" defaultChecked={m.activo} /> Activo</label>
          <label className="flex items-center gap-1"><input type="checkbox" name="atiende" defaultChecked={m.atiende_clientes} /> Atiende</label>
          <Enviar className="btn-2">Guardar</Enviar>
        </form>
      ))}
      <Seccion titulo="Nuevo barbero" className="mt-6">
      <form action={crearBarbero} className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre" name="nombre" />
        <Campo etiqueta="Correo" name="correo" type="email" />
        <CampoClave etiqueta="Contraseña temporal" name="clave" minLength={10} autoComplete="new-password" />
        <Campo etiqueta="Comisión %" name="comision" type="number" defaultValue="50" />
        <Enviar className="btn sm:col-span-2">Crear barbero</Enviar>
      </form>
      </Seccion>
    </>
  );
}
