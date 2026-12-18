'use client';
import { useEffect, useRef } from 'react';
import { salirPorInactividad } from '@/app/login/acciones';

const EVENTOS = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel'];
const AVISO_CADA_MS = 5 * 60 * 1000;   // mientras la persona esté activa, avisa al servidor cada 5 minutos

/** Solo si INACTIVIDAD_HORAS está encendido: cierra la sesión tras ese tiempo sin actividad, aunque la pantalla siga abierta. El servidor lo vuelve a exigir en cada petición. */
export function Inactividad({ limiteMs }) {
  const formulario = useRef(null);
  useEffect(() => {
    let ultima = Date.now();
    let ultimoAviso = Date.now();
    const tocar = () => {
      ultima = Date.now();
      if (ultima - ultimoAviso > AVISO_CADA_MS) { ultimoAviso = ultima; fetch('/api/actividad', { method: 'POST', keepalive: true }).catch(() => {}); }
    };
    const revisar = () => { if (Date.now() - ultima > limiteMs) formulario.current?.requestSubmit(); };
    EVENTOS.forEach((e) => window.addEventListener(e, tocar, { passive: true }));
    const reloj = setInterval(revisar, 30_000);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(); };   // el celular suspende los relojes en segundo plano
    document.addEventListener('visibilitychange', alVolver);
    return () => { EVENTOS.forEach((e) => window.removeEventListener(e, tocar)); clearInterval(reloj); document.removeEventListener('visibilitychange', alVolver); };
  }, [limiteMs]);
  return <form ref={formulario} action={salirPorInactividad} hidden />;
}
