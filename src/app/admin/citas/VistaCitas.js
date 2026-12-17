import Form from 'next/form';
import Link from 'next/link';
import { Enviar } from '@/components/cliente';
import { Titulo, Aviso } from '@/components/ui';
import { ListaCitas } from '@/components/ListaCitas';
import { Paginador } from '@/components/Paginador';
import { FiltrosCitas } from '@/components/FiltrosCitas';
import { urlCitas, ESTADOS, POR_PAGINA } from '@/lib/citas';
import { pasarCita } from './acciones';

const NOMBRE_ESTADO = { confirmada: 'Confirmada', en_curso: 'En curso', completada: 'Completada', cancelada: 'Cancelada', no_asistio: 'No asistió' };

/** Pantalla de citas del admin (sin consultas: recibe los datos ya listos). */
export function VistaCitas({ f, lista, equipo, slug, error, ok }) {
  const todas = f.vista === 'todas';
  const porBarbero = f.vista === 'barbero';
  const paraFiltrar = equipo ?? [];                       // incluye a quienes ya no están activos: sus citas siguen en el historial
  const paraPasar = paraFiltrar.filter((b) => b.activo);
  const pagina = lista.pagina ?? 1;
  const ruta = urlCitas(f, { pagina });
  const mes = (todas ? f.desde || f.fecha : porBarbero ? f.dia || f.fecha : f.fecha).slice(0, 7);
  const opcionesBarbero = <>
    <option value="">Todos los barberos</option>
    {paraFiltrar.map((b) => <option key={b.id} value={b.id}>{b.nombre_publico}{b.activo ? '' : ' (inactivo)'}</option>)}
  </>;
  const pestanas = [['dia', 'Por día'], ['barbero', 'Por barbero'], ['todas', 'Todas las citas']];
  const vacio = todas ? 'No hay citas con esos filtros.'
    : porBarbero ? (f.dia ? 'Este barbero no tiene citas ese día.' : 'Este barbero todavía no tiene citas.')
    : 'No hay citas este día.';

  return (
    <>
      <Titulo detalle="Todo el equipo" accion={<Link className="btn" href={`/b/${slug}`} target="_blank">Agendar cita</Link>}>Citas</Titulo>
      <Aviso error={error} ok={ok} />

      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Vista de citas">
        {pestanas.map(([v, nombre]) => (
          <Link key={v} role="tab" aria-selected={f.vista === v} className={f.vista === v ? 'btn' : 'btn-2'} href={urlCitas(f, { vista: v, pagina: 1 })}>{nombre}</Link>
        ))}
      </div>

      {todas ? (
        <Form action="" className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input type="hidden" name="vista" value="todas" />
          <label className="lg:col-span-2">Barbero<select name="barbero" defaultValue={f.barbero}>{opcionesBarbero}</select></label>
          <label>Estado
            <select name="estado" defaultValue={f.estado}><option value="">Todos</option>{ESTADOS.map((e) => <option key={e} value={e}>{NOMBRE_ESTADO[e]}</option>)}</select>
          </label>
          <label>Desde<input type="date" name="desde" defaultValue={f.desde} /></label>
          <label>Hasta<input type="date" name="hasta" defaultValue={f.hasta} /></label>
          <label>Por página<select name="por" defaultValue={f.por}>{POR_PAGINA.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
            <Enviar className="btn">Filtrar</Enviar>
            <Link className="btn-2" href="/admin/citas?vista=todas">Limpiar</Link>
          </div>
        </Form>
      ) : (
        <FiltrosCitas f={f} equipo={paraFiltrar} />
      )}

      <ListaCitas citas={lista.citas} ruta={ruta} conBarbero={!porBarbero} barberos={paraPasar} pasar={pasarCita} fecha={f.fecha}
        conFecha={todas || porBarbero} vacio={vacio} />
      {(todas || porBarbero) && <Paginador pagina={pagina} paginas={lista.paginas} total={lista.total} por={f.por} opciones={POR_PAGINA}
        enlace={(cambios) => urlCitas(f, cambios)} />}
      <a className="btn-2 mt-4" href={`/admin/citas/reporte?mes=${mes}`} download>Descargar el mes en Excel (CSV)</a>
    </>
  );
}
