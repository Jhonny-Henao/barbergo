import Link from 'next/link';
import { BellRing, Store, Users, Banknote, TriangleAlert, Ban, Plus, MessageCircle, Receipt } from 'lucide-react';
import { exigirSuperadmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Dato, Seccion, Estado, Barras, Vacio } from '@/components/ui';
import { Enviar, CampoClave, InputPesos } from '@/components/cliente';
import { estadoSuscripcion, diasParaVencer, pesos, contarBarberos } from '@/lib/reglas';
import { todasLasFilas } from '@/lib/consultas';
import { mensajeCobro, enlaceWhatsApp } from '@/lib/vencimiento';
import { fechaBogota, sumarDias, ultimosMeses } from '@/lib/tiempo';
import { crearBarberia, registrarPago, restablecerClaveAdmin, enviarRecordatorio } from './acciones';

export default async function Super({ searchParams }) {
  const { db } = await exigirSuperadmin();
  const { error, ok } = await searchParams;
  const meses = ultimosMeses(6);
  const [{ data }, { data: pagos }, { data: fact }, filasEquipo] = await Promise.all([
    db.from('barberias').select('id, nombre, slug, whatsapp, activa, suscripciones(precio_mensual, vence_el, dias_gracia)').order('nombre'),
    db.from('pagos_suscripcion').select('monto, fecha').gte('fecha', `${meses[0].clave}-01T05:00:00Z`),
    db.rpc('facturacion_barberias', { p_meses: 1 }),
    todasLasFilas((a, z) => db.from('equipo').select('barberia_id, rol, atiende_clientes, activo').order('id').range(a, z)),
  ]);
  const barberos = contarBarberos(filasEquipo);
  const facturado = new Map((fact ?? []).map((f) => [f.barberia_id, Number(f.ingresos)]));
  const hoy = fechaBogota();
  const lista = (data ?? []).map((b) => {
    const s = Array.isArray(b.suscripciones) ? b.suscripciones[0] : b.suscripciones;
    return { ...b, s, estado: b.activa ? estadoSuscripcion(s, hoy) : 'desactivada', dias: diasParaVencer(s, hoy), factura: facturado.get(b.id) ?? 0, barberos: barberos.get(b.id) ?? { total: 0, activos: 0 } };
  });
  const porCobrar = lista.filter((b) => b.activa && b.s && ['por_vencer', 'en_gracia', 'suspendida'].includes(b.estado))
    .sort((x, y) => x.dias - y.dias);
  const cuenta = (...e) => lista.filter((b) => e.includes(b.estado)).length;
  const recaudo = meses.map((m) => ({ etiqueta: m.nombre, detalle: m.clave,
    valor: (pagos ?? []).filter((p) => fechaBogota(new Date(p.fecha)).startsWith(m.clave)).reduce((t, p) => t + p.monto, 0) }));

  return (
    <>
      <Titulo detalle="Barberías, pagos y suscripciones">Plataforma</Titulo>
      <Aviso error={error} ok={ok} />
      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Dato titulo="Barberías activas" valor={cuenta('activa', 'por_vencer', 'en_gracia')} icono={Store} />
        <Dato titulo="Tu ingreso mensual" valor={pesos(lista.filter((b) => !['suspendida', 'desactivada'].includes(b.estado)).reduce((t, b) => t + (b.s?.precio_mensual ?? 0), 0))} nota="según planes vigentes" icono={Banknote} />
        <Dato titulo="Por vencer o en gracia" valor={cuenta('por_vencer', 'en_gracia')} icono={TriangleAlert} />
        <Dato titulo="Suspendidas" valor={cuenta('suspendida', 'desactivada')} icono={Ban} />
      </div>
      <div className="mb-4 grid gap-4 sm:grid-cols-2"><Dato titulo="Barberos en la plataforma" valor={[...barberos.values()].reduce((t, c) => t + c.activos, 0)} nota="activos, en todas las barberías" icono={Users} /><Dato titulo="Facturado este mes por todas las barberías" valor={pesos(lista.reduce((t, b) => t + b.factura, 0))} nota="lo que cobran a sus clientes, no es tu ingreso" icono={Receipt} /></div>

      {porCobrar.length > 0 && (
        <Seccion titulo="Por cobrar" sinRelleno className="mb-4">
          <table className="tabla">
            <thead><tr><th>Barbería</th><th>Estado</th><th>Vencimiento</th><th></th></tr></thead>
            <tbody>{porCobrar.map((b) => (
              <tr key={b.id}>
                <td><Link className="font-semibold underline" href={`/super/${b.id}`}>{b.nombre}</Link></td>
                <td><Estado valor={b.estado} /></td>
                <td className="whitespace-nowrap">{b.s.vence_el} ({b.dias === 0 ? 'hoy' : b.dias > 0 ? `en ${b.dias} d` : `hace ${-b.dias} d`})</td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    <form action={enviarRecordatorio}>
                      <input type="hidden" name="id" value={b.id} />
                      <input type="hidden" name="origen" value="lista" />
                      <Enviar className="btn-2"><BellRing size={16} />Enviar aviso</Enviar>
                    </form>
                    <a className="btn-2" target="_blank" rel="noreferrer" href={enlaceWhatsApp(b.whatsapp, mensajeCobro(b.nombre, b.dias, b.s.vence_el, process.env.NEXT_PUBLIC_DATOS_PAGO))}><MessageCircle size={16} />Cobrar por WhatsApp</a>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </Seccion>
      )}
      <Seccion titulo="Pagos recibidos por mes" className="mb-4"><Barras datos={recaudo} formato={pesos} /></Seccion>

      <Seccion titulo="Barberías" sinRelleno className="mb-4">
        {lista.length === 0 ? <div className="p-5"><Vacio>Crea la primera barbería con el formulario de abajo.</Vacio></div> : (
          <table className="tabla">
            <thead><tr><th>Barbería</th><th>Estado</th><th>Vence</th><th>Barberos</th><th>Plan</th><th>Facturó (mes)</th><th>Registrar pago</th><th></th></tr></thead>
            <tbody>
              {lista.map((b) => (
                <tr key={b.id}>
                  <td><Link className="font-semibold underline" href={`/super/${b.id}`}>{b.nombre}</Link><br /><a className="text-xs text-suave underline" href={`/b/${b.slug}`} target="_blank">/b/{b.slug}</a></td>
                  <td><Estado valor={b.estado} /></td>
                  <td className="whitespace-nowrap">{b.s?.vence_el}</td>
                  <td className="whitespace-nowrap">{b.barberos.activos}{b.barberos.total !== b.barberos.activos && <span className="text-xs text-suave"> de {b.barberos.total}</span>}</td>
                  <td className="whitespace-nowrap">{pesos(b.s?.precio_mensual ?? 0)}</td>
                  <td className="whitespace-nowrap">{pesos(b.factura)}</td>
                  <td>
                    <form action={registrarPago} className="flex gap-2">
                      <input type="hidden" name="barberia_id" value={b.id} />
                      <InputPesos name="monto" defaultValue={b.s?.precio_mensual} className="!w-28" aria-label="Monto" />
                      <input name="meses" type="number" defaultValue="1" min="1" max="12" className="!w-16" aria-label="Meses" />
                      <select name="metodo" className="!w-36" aria-label="Medio de pago">
                        <option value="nequi">Nequi</option><option value="efectivo">Efectivo</option>
                        <option value="transferencia">Transferencia</option><option value="daviplata">Daviplata</option>
                      </select>
                      <Enviar className="btn-2">Registrar</Enviar>
                    </form>
                  </td>
                  <td className="whitespace-nowrap">
                    <Link className="btn-2" href={`/super/${b.id}`}>Ver y editar</Link>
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
          <Campo etiqueta="Precio mensual" name="precio" type="pesos" defaultValue="59900" />
          <Campo etiqueta="Vence el" name="vence" type="date" defaultValue={sumarDias(hoy, 30)} />
          <label className="flex items-center gap-2"><input type="checkbox" name="atiende" defaultChecked />El admin también atiende clientes</label>
          <Enviar className="btn sm:col-span-2">Crear barbería</Enviar>
        </form>
      </details>
    </>
  );
}
