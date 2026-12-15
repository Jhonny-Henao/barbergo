import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Seccion } from '@/components/ui';
import { Enviar, Copiar } from '@/components/cliente';
import { SubirFoto } from '@/components/SubirFoto';
import { subirLogo } from '@/app/fotos';
import { guardarDatos } from './acciones';

export default async function MiBarberia({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { error, ok } = await searchParams;
  const { data: b } = await db.from('barberias').select('nombre, direccion, logo_url, slug').eq('id', barberiaId).single();
  return (
    <>
      <Titulo detalle="Así te ven tus clientes al reservar">Mi barbería</Titulo>
      <Aviso error={error} ok={ok} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Seccion titulo="Logo"><SubirFoto accion={subirLogo} nombre={b.nombre} foto={b.logo_url} texto="Cambiar logo" /></Seccion>
        <Seccion titulo="Datos">
          <form action={guardarDatos} className="space-y-3">
            <Campo etiqueta="Nombre" name="nombre" defaultValue={b.nombre} />
            <Campo etiqueta="Dirección" name="direccion" defaultValue={b.direccion ?? ''} placeholder="Cra. 31 # 27-46, Marinilla" required={false} />
            <Enviar>Guardar</Enviar>
          </form>
        </Seccion>
        <Seccion titulo="Link de reservas">
          <p className="mb-3 text-sm text-suave">Pégalo en la respuesta automática de tu WhatsApp Business.</p>
          <Copiar ruta={`/b/${b.slug}`} />
        </Seccion>
      </div>
    </>
  );
}
