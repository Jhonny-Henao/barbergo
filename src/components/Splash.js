'use client';
import { useEffect } from 'react';

const MINIMO_MS = 700;   // que la animación se alcance a ver aunque la app cargue rápido

/** Quita la pantalla de arranque cuando la app ya está lista. El dibujo en sí (#splash) viene en el HTML, para que aparezca de inmediato. */
export function Splash() {
  useEffect(() => {
    const el = document.getElementById('splash');
    if (!el) return;
    const espera = Math.max(0, MINIMO_MS - performance.now());
    const t = setTimeout(() => el.classList.add('listo'), espera);
    return () => clearTimeout(t);
  }, []);
  return null;
}
