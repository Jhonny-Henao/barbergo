import { sesion } from '@/lib/sesion';
import { Titulo, Aviso, Seccion } from '@/components/ui';
import { CampoClave, Enviar } from '@/components/cliente';
import { cambiarClave } from './acciones';
import { SubirFoto } from '@/components/SubirFoto';
import { subirMiFoto } from '@/app/fotos';

export default async function Cuenta({ searchParams }) {
  const { db, user, miembro } = await sesion();
  const { data: yo } = miembro ? await db.from('equipo').select('nombre_publico, foto_url').eq('id', miembro.id).maybeSingle() : { data: null };
  const { error, ok } = await searchParams;
  return (
    <>
      <Titulo detalle={user.email}>Mi cuenta</Titulo>
      <Aviso error={error} ok={ok} />
      {yo && (
        <Seccion titulo="Mi foto" className="mb-4 max-w-md">
          <p className="mb-3 text-sm text-suave">La ven los clientes al reservar.</p>
          <SubirFoto accion={subirMiFoto} nombre={yo.nombre_publico} foto={yo.foto_url} />
        </Seccion>
      )}
      <Seccion titulo="Cambiar contraseña" className="max-w-md">
        <form action={cambiarClave} className="space-y-3">
          <CampoClave etiqueta="Contraseña actual" name="actual" autoComplete="current-password" />
          <CampoClave etiqueta="Contraseña nueva" name="nueva" minLength={10} autoComplete="new-password" />
          <CampoClave etiqueta="Repite la nueva" name="repetir" minLength={10} autoComplete="new-password" />
          <Enviar>Cambiar contraseña</Enviar>
        </form>
      </Seccion>
    </>
  );
}
