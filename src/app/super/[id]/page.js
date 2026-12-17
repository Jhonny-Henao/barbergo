import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Banknote, CalendarCheck, UserX, Users, Scissors, BellRing, MessageCircle, Trash2 } from 'lucide-react';
import { exigirSuperadmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Dato, Seccion, Estado, Barras, Vacio } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { estadoSuscripcion, diasParaVencer, pesos, cuentaComoBarbero } from '@/lib/reglas';
import { fechaBogota, ultimosMeses } from '@/lib/tiempo';
import { mensajeCobro, enlaceWhatsApp } from '@/lib/vencimiento';
import { cambiarEstadoBarberia, editarBarberia, editarSuscripcion, enviarRecordatorio, eliminarBarberia } from '../acciones';

export const metadata = { title: 'Barbería · BarberGo' };

export default async function Detalle({ params, searchParams }) {
  const { id } = await params;
  const { error, ok } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db } = await exigirSuperadmin();

  const [{ data: b }, { data: s }, { data: pagos }, { data: equipo }, { data: fact }, { count: clientes }] = await Promise.all([
    db.from('barberias').select('id, nombre, slug, whatsapp, direccion, ciudad, activa, creada_en').eq('id', id).maybeSingle(),
    db.from('suscripciones').select('plan, precio_mensual, vence_el, dias_gracia').eq('barberia_id', id).maybeSingle(),
    db.from('pagos_suscripcion').select('id, monto, meses, metodo, fecha').eq('barberia_id', id).order('fecha', { ascending: false }).limit(12),
    db.from('equipo').select('id, nombre_publico, rol, activo, atiende_clientes').eq('barberia_id', id).order('rol').order('nombre_publico'),
    db.rpc('facturacion_barberias', { p_meses: 6 }),
    db.from('clientes').select('id', { count: 'exact', head: true }).eq('barberia_id', id),
  ]);
  if (!b) notFound();

  const hoy = fechaBogota();
  const meses = ultimosMeses(6);
  const propias = (fact ?? []).filter((f) => f.barberia_id === id);
  const de = (clave) => propias.find((f) => f.mes === clave);
  const actual = de(meses.at(-1).clave);
  const anterior = de(meses.at(-2).clave);
  const barras = meses.map((m) => ({ etiqueta: m.nombre, detalle: m.clave, valor: Number(de(m.clave)?.ingresos ?? 0) }));
  const total6 = barras.reduce((t, x) => t + x.valor, 0);

  const estado = b.activa ? estadoSuscripcion(s, hoy) : 'desactivada';
  const dias = diasParaVencer(s, hoy);
  const cuando = dias === null ? '' : dias > 0 ? `faltan ${dias} día${dias === 1 ? '' : 's'}` : dias === 0 ? 'vence hoy' : `venció hace ${-dias} día${dias === -1 ? '' : 's'}`;
  const barberos = (equipo ?? []).filter((m) => m.activo && cuentaComoBarbero(m)).length;
  const wa = s ? enlaceWhatsApp(b.whatsapp, mensajeCobro(b.nombre, dias, s.vence_el, process.env.NEXT_PUBLIC_DATOS_PAGO)) : null;

  return (
    <>
      <Titulo detalle={<><a className="underline" href={`/b/${b.slug}`} target="_blank">/b/{b.slug}</a> · creada el {b.creada_en.slice(0, 10)}</>}
        accion={<Link className="btn-2" href="/super"><ArrowLeft size={16} />Todas las barberías</Link>}>{b.nombre}</Titulo>
      <Aviso error={error} ok={ok} />

      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Dato titulo="Facturó este mes" valor={pesos(Number(actual?.ingresos ?? 0))}
          nota={`Mes anterior: ${pesos(Number(anterior?.ingresos ?? 0))}`} icono={Banknote} />
        <Dato titulo="Citas atendidas (mes)" valor={Number(actual?.citas ?? 0)} nota={`Propinas: ${pesos(Number(actual?.propinas ?? 0))}`} icono={CalendarCheck} />
        <Dato titulo="No asistieron (mes)" valor={Number(actual?.no_asistio ?? 0)} icono={UserX} />
        <Dato titulo="Barberos / clientes" valor={`${barberos} / ${clientes ?? 0}`} nota="activos / registrados" icono={Users} />
      </div>

      <Seccion titulo="Lo que la barbería facturó a sus clientes, por mes" className="mb-4">
        <Barras datos={barras} formato={pesos} />
        <p className="mt-3 text-xs text-suave">Suma de servicios cobrados (sin propinas). Últimos 6 meses: {pesos(total6)}. Es lo que factura la barbería, no lo que te paga a ti.</p>
      </Seccion>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Seccion titulo="Suscripción">
          <div className="mb-4 flex flex-wrap items-center gap-2"><Estado valor={estado} />{s && <span className="text-sm text-suave">Vence el {s.vence_el}, {cuando}</span>}</div>
          {s ? (
            <form action={editarSuscripcion} className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="id" value={b.id} />
              <Campo etiqueta="Plan" name="plan" defaultValue={s.plan} />
              <Campo etiqueta="Precio mensual" name="precio_mensual" type="number" min="0" defaultValue={s.precio_mensual} />
              <Campo etiqueta="Vence el" name="vence_el" type="date" defaultValue={s.vence_el} />
              <Campo etiqueta="Días de gracia" name="dias_gracia" type="number" min="0" max="15" defaultValue={s.dias_gracia} />
              <Enviar className="btn sm:col-span-2">Guardar suscripción</Enviar>
            </form>
          ) : <Vacio>Esta barbería no tiene suscripción.</Vacio>}
          {s && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-borde pt-4">
              <form action={enviarRecordatorio}>
                <input type="hidden" name="id" value={b.id} />
                <Enviar className="btn-2"><BellRing size={16} />Enviar aviso al admin</Enviar>
              </form>
              <a className="btn-2" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} />Escribir por WhatsApp</a>
            </div>
          )}
        </Seccion>

        <Seccion titulo="Datos de la barbería">
          <form action={editarBarberia} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={b.id} />
            <Campo etiqueta="Nombre" name="nombre" defaultValue={b.nombre} />
            <Campo etiqueta="Link" name="slug" pattern="[a-z0-9\-]{3,40}" defaultValue={b.slug} />
            <Campo etiqueta="WhatsApp" name="whatsapp" inputMode="tel" defaultValue={b.whatsapp} />
            <label>Ciudad<input name="ciudad" defaultValue={b.ciudad ?? ''} /></label>
            <label className="sm:col-span-2">Dirección<input name="direccion" defaultValue={b.direccion ?? ''} /></label>
            <p className="text-xs text-suave sm:col-span-2">Si cambias el link, el anterior deja de funcionar: avísale a la barbería para que actualice el que compartió.</p>
            <Enviar className="btn sm:col-span-2">Guardar datos</Enviar>
          </form>
        </Seccion>
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Seccion titulo="Pagos de suscripción" sinRelleno>
          {!pagos?.length ? <div className="p-5"><Vacio>Aún no hay pagos registrados. Regístralos desde la lista de barberías.</Vacio></div> : (
            <table className="tabla">
              <thead><tr><th>Fecha</th><th>Monto</th><th>Meses</th><th>Medio</th></tr></thead>
              <tbody>{pagos.map((p) => (
                <tr key={p.id}><td className="whitespace-nowrap">{fechaBogota(new Date(p.fecha))}</td><td>{pesos(p.monto)}</td><td>{p.meses}</td><td className="capitalize">{p.metodo}</td></tr>
              ))}</tbody>
            </table>
          )}
        </Seccion>
        <Seccion titulo="Equipo" sinRelleno>
          {!equipo?.length ? <div className="p-5"><Vacio>Sin personas en el equipo.</Vacio></div> : (
            <table className="tabla">
              <thead><tr><th>Nombre</th><th>Rol</th><th>Estado</th></tr></thead>
              <tbody>{equipo.map((m) => (
                <tr key={m.id}><td className="flex items-center gap-2">{m.rol === 'admin' ? <Users size={14} className="text-acento" /> : <Scissors size={14} className="text-suave" />}{m.nombre_publico}</td>
                  <td>{m.rol}</td><td>{m.activo ? 'activo' : 'inactivo'}</td></tr>
              ))}</tbody>
            </table>
          )}
        </Seccion>
      </div>

      <section className="card border-mal/40">
        <h2 className="mb-1 flex items-center gap-2 font-semibold text-mal"><Trash2 size={18} />Zona de riesgo</h2>
        <p className="mb-4 text-sm text-suave">{b.activa
          ? 'Desactivar la barbería bloquea las reservas y el acceso de su equipo, sin borrar nada. Puedes volver a activarla.'
          : 'La barbería está desactivada: nadie puede reservar ni entrar. Puedes reactivarla o eliminarla para siempre.'}</p>
        <form action={cambiarEstadoBarberia} className="mb-4">
          <input type="hidden" name="id" value={b.id} />
          <input type="hidden" name="activa" value={String(!b.activa)} />
          <Enviar className="btn-2">{b.activa ? 'Desactivar barbería' : 'Reactivar barbería'}</Enviar>
        </form>
        {!b.activa && (
          <form action={eliminarBarberia} className="grid gap-3 border-t border-borde pt-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <input type="hidden" name="id" value={b.id} />
            <label>Para eliminar para siempre, escribe <strong>{b.slug}</strong>
              <input name="confirmar" autoComplete="off" placeholder={b.slug} required />
            </label>
            <Enviar className="btn-2 !border-mal !text-mal">Eliminar todo</Enviar>
            <p className="text-xs text-suave sm:col-span-2">Se borran las citas, clientes, servicios, liquidaciones, pagos y los accesos del equipo. No se puede deshacer; si necesitas conservar algo, descarga antes el reporte de citas desde el panel de la barbería.</p>
          </form>
        )}
      </section>
    </>
  );
}
