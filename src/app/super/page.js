import { Store, Banknote, TriangleAlert, Ban, Plus } from 'lucide-react';
import { exigirSuperadmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Dato, Seccion, Estado, Barras, Vacio } from '@/components/ui';
import { Enviar, CampoClave } from '@/components/cliente';
import { estadoSuscripcion, pesos } from '@/lib/reglas';
import { fechaBogota, sumarDias, ultimosMeses } from '@/lib/tiempo';
import { crearBarberia, registrarPago, cambiarEstadoBarberia, restablecerClaveAdmin } from './acciones';

export default async function Super({ searchParams }) {
  const { db } = await exigirSuperadmin();
  const { error, ok } = await searchParams;
  const meses = ultimosMeses(6);
  const [{ data }, { data: pagos }] = await Promise.all([
    db.from('barberias').select('id, nombre, slug, activa, suscripciones(precio_mensual, vence_el, dias_gracia)').order('nombre'),
    db.from('pagos_suscripcion').select('monto, fecha').gte('fecha', `${meses[0].clave}-01T05:00:00Z`),
  ]);
  const hoy = fechaBogota();
  const lista = (data ?? []).map((b) => {
    const s = Array.isArray(b.suscripciones) ? b.suscripciones[0] : b.suscripciones;
    return { ...b, s, estado: b.activa ? estadoSuscripcion(s, hoy) : 'desactivada' };
  });
  const cuenta = (...e) => lista.filter((b) => e.includes(b.estado)).length;
  const recaudo = meses.map((m) => ({ etiqueta: m.nombre, detalle: m.clave,
    valor: (pagos ?? []).filter((p) => fechaBogota(new Date(p.fecha)).startsWith(m.clave)).reduce((t, p) => t + p.monto, 0) }));

  return (
    <>
      <Titulo detalle="Barberías, pagos y suscripciones">Plataforma</Titulo>
      <Aviso error={error} ok={ok} />
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Dato titulo="Barberías activas" valor={cuenta('activa', 'por_vencer', 'en_gracia')} icono={Store} />
        <Dato titulo="Ingreso mensual" valor={pesos(lista.filter((b) => !['suspendida', 'desactivada'].includes(b.estado)).reduce((t, b) => t + (b.s?.precio_mensual ?? 0), 0))} nota="según planes vigentes" icono={Banknote} />
        <Dato titulo="Por vencer o en gracia" valor={cuenta('por_vencer', 'en_gracia')} icono={TriangleAlert} />
        <Dato titulo="Suspendidas" valor={cuenta('suspendida', 'desactivada')} icono={Ban} />
      </div>
      <Seccion titulo="Pagos recibidos por mes" className="mb-4"><Barras datos={recaudo} formato={pesos} /></Seccion>

      <Seccion titulo="Barberías" sinRelleno className="mb-4">
        {lista.length === 0 ? <div className="p-5"><Vacio>Crea la primera barbería con el formulario de abajo.</Vacio></div> : (
          <table className="tabla">
            <thead><tr><th>Barbería</th><th>Estado</th><th>Vence</th><th>Plan</th><th>Registrar pago</th><th></th></tr></thead>
            <tbody>
              {lista.map((b) => (
                <tr key={b.id}>
                  <td><p className="font-semibold">{b.nombre}</p><a className="text-xs text-suave underline" href={`/b/${b.slug}`} target="_blank">/b/{b.slug}</a></td>
                  <td><Estado valor={b.estado} /></td>
                  <td className="whitespace-nowrap">{b.s?.vence_el}</td>
                  <td className="whitespace-nowrap">{pesos(b.s?.precio_mensual ?? 0)}</td>
                  <td>
                    <form action={registrarPago} className="flex gap-2">
                      <input type="hidden" name="barberia_id" value={b.id} />
                      <input name="monto" type="number" defaultValue={b.s?.precio_mensual} className="!w-28" aria-label="Monto" />
                      <input name="meses" type="number" defaultValue="1" min="1" max="12" className="!w-16" aria-label="Meses" />
                      <select name="metodo" className="!w-36" aria-label="Medio de pago">
                        <option value="nequi">Nequi</option><option value="efectivo">Efectivo</option>
                        <option value="transferencia">Transferencia</option><option value="daviplata">Daviplata</option>
                      </select>
                      <Enviar className="btn-2">Registrar</Enviar>
                    </form>
                  </td>
                  <td>
                    <form action={cambiarEstadoBarberia}>
                      <input type="hidden" name="id" value={b.id} />
                      <input type="hidden" name="activa" value={String(!b.activa)} />
                      <Enviar className="btn-2">{b.activa ? 'Desactivar' : 'Activar'}</Enviar>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Seccion>

      {lista.length > 0 && (
        <details className="card mb-4">
          <summary className="cursor-pointer font-semibold">Cambiar contraseña de un admin</summary>
          <form action={restablecerClaveAdmin} className="mt-5 grid gap-4 sm:grid-cols-3 sm:items-end">
            <label>Barbería<select name="barberia_id">{lista.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select></label>
            <CampoClave etiqueta="Contraseña nueva" name="clave" minLength={10} autoComplete="new-password" />
            <Enviar className="btn-2">Cambiar contraseña</Enviar>
          </form>
        </details>
      )}

      <details className="card" open={lista.length === 0}>
        <summary className="flex cursor-pointer items-center gap-2 font-semibold"><Plus size={18} className="text-acento" />Nueva barbería</summary>
        <form action={crearBarberia} className="mt-5 grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre" name="nombre" />
          <Campo etiqueta="Link (ej: el-corte)" name="slug" pattern="[a-z0-9\-]{3,40}" />
          <Campo etiqueta="WhatsApp" name="whatsapp" inputMode="tel" />
          <Campo etiqueta="Nombre del admin" name="admin" />
          <Campo etiqueta="Correo del admin" name="correo" type="email" />
          <CampoClave etiqueta="Contraseña temporal" name="clave" minLength={10} autoComplete="new-password" />
          <Campo etiqueta="Precio mensual" name="precio" type="number" defaultValue="59900" />
          <Campo etiqueta="Vence el" name="vence" type="date" defaultValue={sumarDias(hoy, 30)} />
          <label className="flex items-center gap-2"><input type="checkbox" name="atiende" defaultChecked />El admin también atiende clientes</label>
          <Enviar className="btn sm:col-span-2">Crear barbería</Enviar>
        </form>
      </details>
    </>
  );
}
