'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, RotateCcw, X, CalendarDays, Clock } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { Captcha } from '@/components/Captcha';
import { Enviar, Girando } from '@/components/cliente';
import { pesos } from '@/lib/reglas';
import { consultarAgenda, reservar, olvidarme } from './acciones';

const FRANJAS = ['Mañana', 'Tarde', 'Noche'];

export function Reserva({ slug, barberos, cliente, citas, inicial, claveCaptcha }) {
  const valido = (barberoId, servicioId) => barberos.find((b) => b.id === barberoId)?.servicios.some((s) => s.id === servicioId);
  const solo = barberos.length === 1 ? barberos[0] : null;
  const desdeLink = valido(inicial.barbero, inicial.servicio);

  const [vista, setVista] = useState('reservar');
  const [barberoId, setBarbero] = useState(desdeLink ? inicial.barbero : solo?.id ?? null);
  const [servicioId, setServicio] = useState(desdeLink ? inicial.servicio : solo?.servicios.length === 1 ? solo.servicios[0].id : null);
  const [dias, setDias] = useState(null);
  const [fecha, setFecha] = useState(null);
  const [inicio, setInicio] = useState(null);
  const [aviso, setAviso] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const [perdida, setPerdida] = useState(''); // otra persona tomó la hora elegida
  const pasoServicio = useRef(null);
  const pasoCuando = useRef(null);

  const barbero = barberos.find((b) => b.id === barberoId);
  const servicio = barbero?.servicios.find((s) => s.id === servicioId);
  const dia = dias?.find((d) => d.fecha === fecha);
  const elegida = dia?.horas.find((h) => h.iso === inicio);

  // Al elegir barbero y servicio se traen los 31 días de una vez.
  useEffect(() => {
    if (!barberoId || !servicioId) return;
    let vigente = true;
    setDias(null); setInicio(null); setAviso('');
    consultarAgenda(slug, barberoId, servicioId).then((r) => {
      if (!vigente) return;
      if (r.error) return setAviso(r.error);
      setDias(r.dias);
      setFecha((actual) => (r.dias.find((d) => d.fecha === actual)?.horas.length ? actual : r.dias.find((d) => d.horas.length)?.fecha ?? null));
    }).catch(() => vigente && setAviso('No hay conexión. Intenta de nuevo.'));
    return () => { vigente = false; };
  }, [slug, barberoId, servicioId, recarga]);

  const bajarA = (ref) => setTimeout(() => ref.current?.scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start',
  }), 50);

  function elegirBarbero(b) {
    setBarbero(b.id);
    const igual = b.servicios.find((s) => s.nombre === servicio?.nombre) ?? (b.servicios.length === 1 ? b.servicios[0] : null);
    setServicio(igual?.id ?? null);
    bajarA(pasoServicio);
  }

  function repetir(c) {
    setBarbero(c.barberoId); setServicio(c.servicioId); setVista('reservar');
    bajarA(pasoCuando);
  }

  const proximas = citas.filter((c) => c.proxima).reverse();
  const historial = citas.filter((c) => !c.proxima);
  const deSiempre = citas.find((c) => c.estado !== 'cancelada' && valido(c.barberoId, c.servicioId));

  return (
    <>
      <div role="tablist" className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-panel-2 p-1">
        {[['reservar', 'Reservar'], ['citas', 'Mis citas']].map(([id, texto]) => (
          <button key={id} role="tab" type="button" aria-selected={vista === id} onClick={() => setVista(id)}
            className={`min-h-11 rounded-lg text-sm font-semibold ${vista === id ? 'bg-panel text-texto shadow-sm' : 'text-suave'}`}>
            {texto}{id === 'citas' && proximas.length > 0 && <span className="ml-2 rounded-full bg-acento px-2 py-0.5 text-xs text-sobre-acento">{proximas.length}</span>}
          </button>
        ))}
      </div>

      {vista === 'citas' ? (
        <MisCitas slug={slug} proximas={proximas} historial={historial} repetir={repetir} puedeRepetir={(c) => valido(c.barberoId, c.servicioId)} />
      ) : (<>
        {cliente && <p className="mt-5 text-suave">Hola, <b className="text-texto">{cliente.nombre.split(' ')[0]}</b>.</p>}
        {deSiempre && !inicio && (
          <button type="button" onClick={() => repetir(deSiempre)} className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-acento bg-acento-tinte p-3 text-left">
            <Avatar nombre={deSiempre.barbero} foto={deSiempre.foto} />
            <span className="min-w-0 flex-1"><span className="block font-semibold">Lo de siempre</span><span className="block truncate text-sm text-suave">{deSiempre.servicio} con {deSiempre.barbero}</span></span>
            <RotateCcw size={18} className="shrink-0 text-acento" />
          </button>
        )}

        <h2 className="titular mb-3 mt-6 text-2xl">¿Con quién?</h2>
        {barberos.length === 0 && <p className="card">Todavía no hay barberos disponibles para reservar.</p>}
        <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2">
          {barberos.map((b) => (
            <button key={b.id} type="button" onClick={() => elegirBarbero(b)} aria-pressed={b.id === barberoId}
              className={`w-32 shrink-0 snap-start overflow-hidden rounded-2xl border-2 bg-panel text-left ${b.id === barberoId ? 'border-acento' : 'border-borde'}`}>
              <span className="relative block">
                <Avatar nombre={b.nombre} foto={b.foto} className="aspect-[4/5] w-full !text-4xl" />
                {b.id === barberoId && <span className="absolute right-2 top-2 rounded-full bg-acento p-1 text-sobre-acento"><Check size={14} /></span>}
              </span>
              <span className="block truncate px-2.5 py-2 text-sm font-semibold">{b.nombre}</span>
            </button>
          ))}
        </div>

        <div ref={pasoServicio} className="scroll-mt-4">
          {barbero && (<>
            <h2 className="titular mb-3 mt-5 text-2xl">¿Qué te vas a hacer?</h2>
            <div className="space-y-2">
              {barbero.servicios.map((s) => (
                <button key={s.id} type="button" onClick={() => { setServicio(s.id); bajarA(pasoCuando); }} aria-pressed={s.id === servicioId}
                  className={`flex w-full items-center gap-3 rounded-2xl border-2 bg-panel p-4 text-left ${s.id === servicioId ? 'border-acento bg-acento-tinte' : 'border-borde'}`}>
                  <span className="min-w-0 flex-1"><span className="block font-semibold first-letter:uppercase">{s.nombre}</span><span className="block text-sm text-suave">{s.min} minutos</span></span>
                  <span className="font-bold tabular-nums">{pesos(s.precio)}</span>
                </button>
              ))}
            </div>
          </>)}
        </div>

        <div ref={pasoCuando} className="scroll-mt-4">
          {servicio && (<>
            <h2 className="titular mb-3 mt-7 text-2xl">¿Cuándo?</h2>
            {perdida && <p role="alert" className="mb-3 rounded-lg border border-mal/40 bg-mal/10 p-3 text-sm text-mal">{perdida}</p>}
            {aviso && <p role="alert" className="rounded-lg border border-mal/40 bg-mal/10 p-3 text-sm text-mal">{aviso}</p>}
            {!dias && !aviso && <p role="status" className="flex items-center gap-2 py-6 text-suave"><Girando tam={20} />Buscando horas libres…</p>}
            {dias && !fecha && <p className="card">No quedan horas en los próximos 30 días. Prueba con otro barbero.</p>}
            {dias && fecha && (<>
              <p className="mb-2 text-sm text-suave first-letter:uppercase">{dia?.mes}</p>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
                {dias.map((d) => (
                  <button key={d.fecha} type="button" disabled={!d.horas.length} onClick={() => { setFecha(d.fecha); setInicio(null); }} aria-pressed={d.fecha === fecha}
                    className={`w-14 shrink-0 rounded-xl border-2 py-2 text-center disabled:opacity-35 ${d.fecha === fecha ? 'border-acento bg-acento text-sobre-acento' : 'border-borde bg-panel'}`}>
                    <span className="block text-xs first-letter:uppercase">{d.semana}</span>
                    <span className="titular block text-2xl leading-none">{d.dia}</span>
                  </button>
                ))}
              </div>
              {FRANJAS.map((f) => {
                const horas = dia?.horas.filter((h) => h.franja === f) ?? [];
                return horas.length === 0 ? null : (
                  <div key={f} className="mt-4">
                    <h3 className="mb-2 text-sm font-semibold text-suave">{f}</h3>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {horas.map((h) => (
                        <button key={h.iso} type="button" onClick={() => { setInicio(h.iso); setPerdida(''); }} aria-pressed={h.iso === inicio}
                          className={`min-h-11 rounded-xl border-2 text-sm font-semibold tabular-nums ${h.iso === inicio ? 'border-acento bg-acento text-sobre-acento' : 'border-borde bg-panel'}`}>{h.texto}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </>)}
          </>)}
        </div>

        {cliente && (
          <form action={olvidarme} className="mt-8 text-center">
            <input type="hidden" name="slug" value={slug} />
            <button className="text-sm text-suave underline">No soy {cliente.nombre.split(' ')[0]}, borrar mis datos de este celular</button>
          </form>
        )}
      </>)}

      {vista === 'reservar' && elegida && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-borde bg-panel/95 p-4 backdrop-blur">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <p className="min-w-0 flex-1 text-sm"><b className="block first-letter:uppercase">{dia.semana} {dia.dia} de {dia.mes}, {elegida.texto}</b><span className="text-suave">{pesos(servicio.precio)}</span></p>
            <button type="button" className="btn min-h-12 px-6" onClick={() => setConfirmando(true)}>Continuar</button>
          </div>
        </div>
      )}

      {confirmando && elegida && (
        <Confirmar slug={slug} barbero={barbero} servicio={servicio} dia={dia} hora={elegida} cliente={cliente} claveCaptcha={claveCaptcha}
          cerrar={() => setConfirmando(false)}
          horaPerdida={(mensaje) => { setPerdida(mensaje); setConfirmando(false); setInicio(null); setRecarga((n) => n + 1); }} />
      )}
    </>
  );
}

function Confirmar({ slug, barbero, servicio, dia, hora, cliente, claveCaptcha, cerrar, horaPerdida }) {
  const [estado, accion] = useActionState(reservar, null);
  const [editar, setEditar] = useState(!cliente);
  const [datos, setDatos] = useState({ nombre: cliente?.nombre ?? '', celular: cliente?.celular ?? '', acepto: Boolean(cliente) });
  const ventana = useRef(null);

  useEffect(() => { ventana.current?.showModal(); }, []);
  // Si la hora se la ganó otra persona, se vuelve a la agenda actualizada con el motivo.
  useEffect(() => { if (/hora (ya|fue)/i.test(estado?.error ?? '')) horaPerdida(estado.error); }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <dialog ref={ventana} onClose={cerrar} className="hoja">
      <div className="flex items-center justify-between">
        <h2 className="titular text-2xl">Revisa tu turno</h2>
        <button type="button" onClick={cerrar} className="btn-2 !px-2.5" aria-label="Cerrar"><X size={18} /></button>
      </div>

      <div className="tiquete mt-3">
        <div className="flex items-center gap-3">
          <Avatar nombre={barbero.nombre} foto={barbero.foto} className="h-14 w-14 rounded-full" />
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{barbero.nombre}</p><p className="text-sm text-suave first-letter:uppercase">{servicio.nombre}</p></div>
          <p className="titular text-2xl">{pesos(servicio.precio)}</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-dashed border-borde pt-3 text-sm">
          <p className="flex items-center gap-2"><CalendarDays size={16} className="shrink-0 text-acento" /><span className="first-letter:uppercase">{dia.semana} {dia.dia} de {dia.mes}</span></p>
          <p className="flex items-center gap-2"><Clock size={16} className="shrink-0 text-acento" />{hora.texto}</p>
        </div>
      </div>

      <form action={accion} className="mt-4 space-y-3">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="barbero" value={barbero.id} />
        <input type="hidden" name="servicio" value={servicio.id} />
        <input type="hidden" name="inicio" value={hora.iso} />
        {editar ? (<>
          <label>Tu nombre<input name="nombre" required minLength={2} maxLength={60} autoComplete="name" value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} /></label>
          <label>Tu celular<input name="celular" required inputMode="tel" autoComplete="tel" value={datos.celular} onChange={(e) => setDatos({ ...datos, celular: e.target.value })} /></label>
          <label className="flex items-start gap-2 font-normal">
            <input type="checkbox" name="acepto" required checked={datos.acepto} onChange={(e) => setDatos({ ...datos, acepto: e.target.checked })} />
            <span>Autorizo el uso de mi nombre y celular para gestionar mi cita (Ley 1581 de 2012). <a href="/privacidad" target="_blank" className="underline">Ver política</a></span>
          </label>
        </>) : (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-panel-2 p-3 text-sm">
            <p>A nombre de <b>{datos.nombre}</b><span className="block text-suave">{datos.celular}</span></p>
            <button type="button" className="underline" onClick={() => setEditar(true)}>Cambiar</button>
            <input type="hidden" name="nombre" value={datos.nombre} />
            <input type="hidden" name="celular" value={datos.celular} />
            <input type="hidden" name="acepto" value="on" />
          </div>
        )}
        {claveCaptcha && <Captcha clave={claveCaptcha} />}
        {estado?.error && <p role="alert" className="rounded-lg border border-mal/40 bg-mal/10 p-3 text-sm text-mal">{estado.error}</p>}
        <Enviar className="btn min-h-12 w-full text-base">Confirmar reserva</Enviar>
      </form>
    </dialog>
  );
}

function MisCitas({ slug, proximas, historial, repetir, puedeRepetir }) {
  const fila = (c) => (
    <li key={c.token} className="card !p-4">
      <div className="flex items-center gap-3">
        <Avatar nombre={c.barbero} foto={c.foto} />
        <div className="min-w-0 flex-1">
          <p className="font-bold first-letter:uppercase">{c.cuando}</p>
          <p className="truncate text-sm text-suave">{c.servicio} con {c.barbero}, {pesos(c.precio)}</p>
          {!c.proxima && <p className="text-xs text-suave">{c.estado === 'cancelada' ? 'Cancelada' : c.estado === 'no_asistio' ? 'No asististe' : 'Realizada'}</p>}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        {c.proxima && <Link href={`/cita/${c.token}`} className="btn-2 flex-1">Ver o cambiar</Link>}
        {!c.proxima && puedeRepetir(c) && <button type="button" className="btn-2 flex-1" onClick={() => repetir(c)}><RotateCcw size={16} />Reservar igual</button>}
      </div>
    </li>
  );
  return (
    <div className="mt-5">
      <h2 className="titular mb-3 text-2xl">Próximas</h2>
      {proximas.length ? <ul className="space-y-3">{proximas.map(fila)}</ul> : <p className="card text-sm text-suave">No tienes citas pendientes.</p>}
      {historial.length > 0 && (<><h2 className="titular mb-3 mt-7 text-2xl">Historial</h2><ul className="space-y-3">{historial.map(fila)}</ul></>)}
      <p className="mt-6 text-center text-xs text-suave">Aquí ves las citas reservadas desde este celular.</p>
    </div>
  );
}
