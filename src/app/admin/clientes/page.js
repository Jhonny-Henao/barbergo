import Form from 'next/form';
import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Seccion, Vacio } from '@/components/ui';
import { Enviar } from '@/components/cliente';
import { pesos } from '@/lib/reglas';
import { fechaBogota } from '@/lib/tiempo';
import { guardarNota } from './acciones';

export default async function Clientes({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { error, ok, q = '' } = await searchParams;
  // Solo letras, números y espacios: el texto va dentro de un filtro.
  const buscar = String(q).replace(/[^\p{L}\p{N} ]/gu, '').slice(0, 40).trim();
  let consulta = db.from('clientes').select('id, nombre, telefono, notas, citas(inicio, estado, precio)')
    .eq('barberia_id', barberiaId).order('creado_en', { ascending: false }).limit(100);
  if (buscar) consulta = consulta.or(`nombre.ilike.%${buscar}%,telefono.ilike.%${buscar}%`);
  const { data } = await consulta;

  return (
    <>
      <Titulo detalle="Historial y notas (se muestran hasta 100)">Clientes</Titulo>
      <Aviso error={error} ok={ok} />
      <Form action="" className="mb-4 flex max-w-sm gap-2"><input name="q" defaultValue={buscar} placeholder="Buscar por nombre o celular" aria-label="Buscar" /><Enviar className="btn-2">Buscar</Enviar></Form>
      <Seccion sinRelleno>
        {!data?.length ? <div className="p-5"><Vacio>{buscar ? 'Nadie coincide con la búsqueda.' : 'Los clientes aparecen aquí al reservar.'}</Vacio></div> : (
          <table className="tabla"><thead><tr><th>Cliente</th><th>Visitas</th><th>Última visita</th><th>Total</th><th>No asistió</th><th>Notas</th></tr></thead>
            <tbody>{data.map((c) => {
              const hechas = c.citas.filter((x) => x.estado === 'completada').sort((a, b) => a.inicio.localeCompare(b.inicio));
              return (
                <tr key={c.id}>
                  <td><p className="font-semibold">{c.nombre}</p><p className="text-xs text-suave">{c.telefono ?? 'sin celular'}</p></td>
                  <td>{hechas.length}</td>
                  <td className="whitespace-nowrap">{hechas.length ? fechaBogota(new Date(hechas.at(-1).inicio)) : 'Aún no'}</td>
                  <td>{pesos(hechas.reduce((t, x) => t + x.precio, 0))}</td>
                  <td>{c.citas.filter((x) => x.estado === 'no_asistio').length}</td>
                  <td><form action={guardarNota} className="flex min-w-56 gap-2"><input type="hidden" name="id" value={c.id} /><input name="notas" defaultValue={c.notas ?? ''} maxLength={300} aria-label={`Nota de ${c.nombre}`} /><Enviar className="btn-2">Guardar</Enviar></form></td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </Seccion>
    </>
  );
}
