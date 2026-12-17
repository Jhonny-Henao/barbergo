import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Seccion } from '@/components/ui';
import { Enviar, CampoClave } from '@/components/cliente';
import { SubirFoto } from '@/components/SubirFoto';
import { subirFotoBarbero } from '@/app/fotos';
import { clienteAdmin } from '@/lib/supabase/admin';
import { crearBarbero, actualizarBarbero, restablecerClave, editarBarbero, eliminarBarbero } from './acciones';

export default async function Equipo({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { error, ok } = await searchParams;
  const { data } = await db.from('equipo').select('*').eq('barberia_id', barberiaId).order('nombre_publico');

  // Correo y celular no los puede leer el admin con su sesión: el servidor los pide solo de ESTE equipo, ya comprobado que es admin.
  const barberos = (data ?? []).filter((m) => m.rol === 'barbero');
  const ver = clienteAdmin();
  const [{ data: perfiles }, correos] = await Promise.all([
    barberos.length ? ver.from('perfiles').select('id, telefono').in('id', barberos.map((m) => m.usuario_id)) : { data: [] },
    Promise.all(barberos.map((m) => ver.auth.admin.getUserById(m.usuario_id).then((r) => [m.usuario_id, r.data?.user?.email ?? '']))),
  ]);
  const celular = new Map((perfiles ?? []).map((p) => [p.id, p.telefono ?? '']));
  const correo = new Map(correos);

  return (
    <>
      <Titulo detalle="Comisión, acceso y quién aparece en la reserva">Barberos</Titulo>
      <Aviso error={error} ok={ok} />
      {data?.map((m) => (
        <div key={m.id}>
        <div className="mb-2 mt-5"><SubirFoto accion={subirFotoBarbero} id={m.id} nombre={m.nombre_publico} foto={m.foto_url} /></div>
        <form action={actualizarBarbero} className="card mb-3 flex flex-wrap items-center gap-4">
          <input type="hidden" name="id" value={m.id} />
          <b className="w-full">{m.nombre_publico} {m.rol === 'admin' && '(admin)'}</b>
          <label className="flex items-center gap-2">Comisión % <input name="comision" type="number" min="0" max="100" defaultValue={m.comision_pct} className="!w-24" /></label>
          <label className="flex items-center gap-1"><input type="checkbox" name="activo" defaultChecked={m.activo} /> Activo</label>
          <label className="flex items-center gap-1"><input type="checkbox" name="atiende" defaultChecked={m.atiende_clientes} /> Atiende</label>
          <Enviar className="btn-2">Guardar</Enviar>
        </form>
        {m.rol === 'barbero' && (
          <>
          <details className="-mt-1 mb-2 px-2 text-sm">
            <summary className="cursor-pointer text-suave">Editar datos de {m.nombre_publico}</summary>
            <form action={editarBarbero} className="mt-2 grid max-w-2xl gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={m.id} />
              <Campo etiqueta="Nombre" name="nombre" defaultValue={m.nombre_publico} />
              <Campo etiqueta="Celular" name="celular" required={false} inputMode="tel" defaultValue={celular.get(m.usuario_id)} placeholder="300 123 4567" />
              <Campo etiqueta="Correo (con el que entra)" name="correo" type="email" defaultValue={correo.get(m.usuario_id)} />
              <div className="flex items-end"><Enviar className="btn-2">Guardar datos</Enviar></div>
            </form>
          </details>
          <details className="mb-2 px-2 text-sm">
            <summary className="cursor-pointer text-suave">Cambiar contraseña de {m.nombre_publico}</summary>
            <form action={restablecerClave} className="mt-2 flex max-w-md items-end gap-2">
              <input type="hidden" name="id" value={m.id} />
              <CampoClave etiqueta="Contraseña nueva" name="clave" minLength={10} autoComplete="new-password" />
              <Enviar className="btn-2">Cambiar</Enviar>
            </form>
          </details>
          <details className="mb-4 px-2 text-sm">
            <summary className="cursor-pointer text-mal">Eliminar a {m.nombre_publico}</summary>
            <form action={eliminarBarbero} className="mt-2 grid max-w-2xl gap-3">
              <input type="hidden" name="id" value={m.id} />
              <p className="text-suave">Solo se puede eliminar a quien nunca tuvo citas, pagos ni adelantos (por ejemplo, uno creado por error). Si ya trabajó, desmarca <b>Activo</b> arriba: pierde el acceso y su historial se conserva.</p>
              <label className="flex items-center gap-2"><input type="checkbox" name="confirmo" required /> Confirmo que quiero eliminar a {m.nombre_publico} para siempre</label>
              <div><Enviar className="btn-2 !border-mal !text-mal">Eliminar barbero</Enviar></div>
            </form>
          </details>
          </>
        )}
        </div>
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
