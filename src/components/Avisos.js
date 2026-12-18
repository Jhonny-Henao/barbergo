'use client';
import { useEffect, useState } from 'react';
import { Bell, BellRing } from 'lucide-react';
import { guardarDispositivo, probarAviso } from '@/app/avisos';
import { Girando } from './cliente';
import { avisosSoportados, sincronizarDispositivo } from '@/lib/avisos-cliente';

/** Activa en ESTE dispositivo los avisos de reservas. */
export function Avisos({ clave }) {
  const [estado, setEstado] = useState('cargando'); // sin_llaves | no_soporta | bloqueado | apagado | activo
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    (async () => {
      if (!clave) return setEstado('sin_llaves');
      if (!avisosSoportados()) return setEstado('no_soporta');
      if (Notification.permission === 'denied') return setEstado('bloqueado');
      // Con el permiso ya dado, queda activo solo (aunque la suscripción se haya perdido); si no, muestra el botón.
      try { setEstado(await sincronizarDispositivo(clave, guardarDispositivo) ? 'activo' : 'apagado'); } catch { setEstado('apagado'); }
    })();
  }, [clave]);

  async function activar() {
    setOcupado(true); setMensaje('');
    try {
      if (await Notification.requestPermission() !== 'granted') return setEstado('bloqueado');
      if (!await sincronizarDispositivo(clave, guardarDispositivo)) throw new Error();
      setEstado('activo');
    } catch { setMensaje('No se pudieron activar. Intenta de nuevo.'); }
    finally { setOcupado(false); }
  }

  async function probar() {
    setOcupado(true); setMensaje('');
    try { setMensaje(await probarAviso() ? 'Enviado. Debe llegar en unos segundos.' : 'No se pudo enviar.'); }
    catch { setMensaje('No se pudo enviar.'); }
    finally { setOcupado(false); }
  }

  if (estado === 'cargando') return null;
  return (
    <div className="card mb-4 flex flex-wrap items-center gap-3 text-sm">
      {estado === 'activo' ? <BellRing size={20} className="text-acento" /> : <Bell size={20} className="text-suave" />}
      <p className="min-w-0 flex-1">
        {estado === 'activo' && 'Avisos activados en este dispositivo.'}
        {estado === 'apagado' && 'Recibe un aviso cuando te reserven, cambien o cancelen.'}
        {estado === 'bloqueado' && 'Los avisos están bloqueados. Permítelos en los ajustes del navegador para este sitio.'}
        {estado === 'sin_llaves' && 'Avisos sin configurar: faltan las llaves VAPID en el servidor (guía, sección I).'}
        {estado === 'no_soporta' && 'Para recibir avisos en iPhone hay que instalar BarberGo en tu pantalla de inicio:'}
        {estado === 'no_soporta' && (
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-suave">
            <li>Abre esta página en <b className="text-texto">Safari</b> (no en Brave ni Chrome).</li>
            <li>Toca <b className="text-texto">Compartir</b> (cuadro con flecha) y luego <b className="text-texto">Agregar a inicio</b>.</li>
            <li>Abre BarberGo desde el <b className="text-texto">ícono nuevo</b> e inicia sesión.</li>
            <li>Entra a Mi agenda y toca <b className="text-texto">Activar avisos</b>.</li>
          </ol>
        )}
        {mensaje && <span className="block text-suave">{mensaje}</span>}
      </p>
      {estado === 'apagado' && <button type="button" className="btn" onClick={activar} disabled={ocupado}>{ocupado && <Girando />}Activar avisos</button>}
      {estado === 'activo' && <button type="button" className="btn-2" onClick={probar} disabled={ocupado}>{ocupado && <Girando />}Probar</button>}
    </div>
  );
}
