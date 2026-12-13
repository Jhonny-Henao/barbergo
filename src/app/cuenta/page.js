import { sesion } from '@/lib/sesion';
import { Titulo, Aviso, Seccion } from '@/components/ui';
import { CampoClave, Enviar } from '@/components/cliente';
import { cambiarClave } from './acciones';

export default async function Cuenta({ searchParams }) {
  const { user } = await sesion();
  const { error, ok } = await searchParams;
  return (
    <>
      <Titulo detalle={user.email}>Mi cuenta</Titulo>
      <Aviso error={error} ok={ok} />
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
