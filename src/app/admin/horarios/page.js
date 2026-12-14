import Link from 'next/link';
import { exigirAdmin } from '@/lib/sesion';
import { Titulo, Aviso, Campo, Vacio } from '@/components/ui';
import { Enviar, CargandoEnlace } from '@/components/cliente';
import { hora, diaCorto, fechaBogota } from '@/lib/tiempo';
import { guardarHorario, bloquear, quitarBloqueo } from './acciones';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export default async function Horarios({ searchParams }) {
  const { db, barberiaId } = await exigirAdmin();
  const { barbero, error, ok } = await searchParams;
  const { data: barberos } = await db.from('equipo').select('id, nombre_publico')
    .eq('barberia_id', barberiaId).eq('activo', true).eq('atiende_clientes', true).order('nombre_publico');
  const actual = barberos?.find((b) => b.id === barbero) ?? barberos?.[0];
  const { data: filas } = actual
    ? await db.from('horarios').select('dia_semana, desde, hasta').eq('equipo_id', actual.id).order('dia_semana').order('desde')
    : { data: [] };
  const { data: bloqueos } = actual
    ? await db.from('bloqueos').select('id, inicio, fin, motivo').eq('equipo_id', actual.id).gte('fin', new Date().toISOString()).order('inicio')
    : { data: [] };

  return (
    <>
      <Titulo detalle="De aquí salen las horas que ve el cliente">Horarios</Titulo>
      <Aviso error={error} ok={ok} />
      <div className="mb-3 flex flex-wrap gap-2">
        {barberos?.map((b) => <Link key={b.id} href={`?barbero=${b.id}`} className={`chip ${b.id === actual?.id ? 'chip-on' : ''}`}>{b.nombre_publico}<CargandoEnlace /></Link>)}
      </div>
      {actual && (
        <>
          <div className="card mb-4 text-sm">
            {filas?.length ? filas.map((f, i) => <p key={i}>{DIAS[f.dia_semana]} {f.desde.slice(0, 5)}–{f.hasta.slice(0, 5)}</p>) : 'Sin horario: no aparecen horas para reservar.'}
          </div>
          <form key={actual.id} action={guardarHorario} className="card grid grid-cols-2 gap-4">
            <input type="hidden" name="equipo_id" value={actual.id} />
            <div className="col-span-2 flex flex-wrap gap-3">
              {DIAS.map((d, i) => <label key={d} className="flex items-center gap-1"><input type="checkbox" name="dias" value={i} defaultChecked={i !== 0} /> {d}</label>)}
            </div>
            <Campo etiqueta="Abre" name="desde" type="time" defaultValue="09:00" />
            <Campo etiqueta="Cierra" name="hasta" type="time" defaultValue="19:00" />
            <Campo etiqueta="Almuerzo desde" name="pausa_desde" type="time" required={false} />
            <Campo etiqueta="Almuerzo hasta" name="pausa_hasta" type="time" required={false} />
            <Enviar className="btn col-span-2">Guardar horario semanal</Enviar>
          </form>
          <h2 className="mb-3 mt-6 font-semibold">Bloquear horas (permiso, vacaciones)</h2>
          <form action={bloquear} className="card grid grid-cols-2 gap-4">
            <input type="hidden" name="equipo_id" value={actual.id} />
            <Campo etiqueta="Fecha" name="fecha" type="date" />
            <Campo etiqueta="Motivo" name="motivo" required={false} />
            <Campo etiqueta="Desde" name="desde" type="time" />
            <Campo etiqueta="Hasta" name="hasta" type="time" />
            <Enviar className="btn col-span-2">Bloquear</Enviar>
          </form>
          <div className="mt-4 space-y-2">
            {!bloqueos?.length && <Vacio>No hay horas bloqueadas.</Vacio>}
            {bloqueos?.map((x) => (
              <form key={x.id} action={quitarBloqueo} className="card flex items-center justify-between gap-3 !py-3 text-sm">
                <input type="hidden" name="id" value={x.id} /><input type="hidden" name="equipo_id" value={actual.id} />
                <p>{diaCorto(fechaBogota(new Date(x.inicio)))}, {hora(x.inicio)} a {hora(x.fin)}{x.motivo && ` (${x.motivo})`}</p>
                <Enviar className="btn-2">Quitar</Enviar>
              </form>
            ))}
          </div>
        </>
      )}
    </>
  );
}
