import Form from 'next/form';
import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Seccion, Vacio } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { pesos } from '@/lib/reglas';
import { fechaBogota } from '@/lib/tiempo';
import { crearGasto, borrarGasto } from './acciones';

export default async function Gastos({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { error, ok, mes: m } = await searchParams;
  const hoy = fechaBogota();
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(m ?? '') ? m : hoy.slice(0, 7);
  const [a, n] = mes.split('-').map(Number);
  const siguiente = new Date(Date.UTC(a, n, 1)).toISOString().slice(0, 10);
  const { data } = await db.from('gastos').select('id, categoria, monto, fecha').eq('barberia_id', barberiaId)
    .gte('fecha', `${mes}-01`).lt('fecha', siguiente).order('fecha', { ascending: false });
  const total = (data ?? []).reduce((t, g) => t + g.monto, 0);

  return (
    <>
      <Titulo detalle={`Total del mes: ${pesos(total)}`}>Gastos</Titulo>
      <Aviso error={error} ok={ok} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Seccion titulo="Nuevo gasto" className="self-start">
          <form action={crearGasto} className="grid gap-3">
            <Campo etiqueta="Categoría" name="categoria" placeholder="Arriendo, insumos, servicios…" />
            <Campo etiqueta="Monto" name="monto" type="number" min="1" />
            <Campo etiqueta="Fecha" name="fecha" type="date" defaultValue={hoy} />
            <Enviar>Registrar gasto</Enviar>
          </form>
        </Seccion>
        <div className="lg:col-span-2">
          <Form action="" className="mb-4 flex max-w-xs gap-2"><input type="month" name="mes" defaultValue={mes} aria-label="Mes" /><Enviar className="btn-2">Ver</Enviar></Form>
          <Seccion sinRelleno>
            {!data?.length ? <div className="p-5"><Vacio>No hay gastos en este mes.</Vacio></div> : (
              <table className="tabla"><thead><tr><th>Fecha</th><th>Categoría</th><th>Monto</th><th></th></tr></thead>
                <tbody>{data.map((g) => (
                  <tr key={g.id}><td className="whitespace-nowrap">{g.fecha}</td><td>{g.categoria}</td><td className="font-semibold">{pesos(g.monto)}</td>
                    <td><form action={borrarGasto}><input type="hidden" name="id" value={g.id} /><Enviar className="btn-2">Borrar</Enviar></form></td></tr>
                ))}</tbody>
              </table>
            )}
          </Seccion>
        </div>
      </div>
    </>
  );
}
