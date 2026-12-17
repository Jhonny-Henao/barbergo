'use client';
import { useEffect, useRef } from 'react';
import { LIMITE_MS } from '@/lib/inactividad';
import { salirPorInactividad } from '@/app/login/acciones';

const EVENTOS = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel'];
const AVISO_CADA_MS = 5 * 60 * 1000;   // mientras la persona esté activa, avisa al servidor cada 5 minutos

/** Cierra la sesión tras 1 hora sin actividad, aunque la pantalla siga abierta. El servidor lo vuelve a exigir en cada petición. */
export function Inactividad() {
  const formulario = useRef(null);
  useEffect(() => {
    let ultima = Date.now();
    let ultimoAviso = Date.now();
    const tocar = () => {
      ultima = Date.now();
      if (ultima - ultimoAviso > AVISO_CADA_MS) { ultimoAviso = ultima; fetch('/api/actividad', { method: 'POST', keepalive: true }).catch(() => {}); }
    };
    const revisar = () => { if (Date.now() - ultima > LIMITE_MS) formulario.current?.requestSubmit(); };
    EVENTOS.forEach((e) => window.addEventListener(e, tocar, { passive: true }));
    const reloj = setInterval(revisar, 30_000);
    const alVolver = () => { if (document.visibilityState === 'visible') revisar(); };   // el celular suspende los relojes en segundo plano
    document.addEventListener('visibilitychange', alVolver);
    return () => { EVENTOS.forEach((e) => window.removeEventListener(e, tocar)); clearInterval(reloj); document.removeEventListener('visibilitychange', alVolver); };
  }, []);
  return <form ref={formulario} action={salirPorInactividad} hidden />;
}
