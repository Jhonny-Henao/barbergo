'use client';
import { useEffect } from 'react';

const PAUSA_FINAL_MS = 250;   // la barra llena se queda un instante antes de abrir la pantalla

/** Quita la pantalla de arranque cuando la barra terminó de llenarse (3 s la primera vez por sesión, 0,6 s en las siguientes)
 *  y la app ya está lista. El dibujo (#splash) viene en el HTML para que aparezca de inmediato. */
export function Splash() {
  useEffect(() => {
    const el = document.getElementById('splash');
    if (!el) return;
    let visto = false;
    try { visto = sessionStorage.getItem('splash') === '1'; sessionStorage.setItem('splash', '1'); } catch { /* sin almacenamiento: se muestra completa */ }
    if (visto) el.classList.add('rapido');
    const abrir = () => setTimeout(() => el.classList.add('listo'), PAUSA_FINAL_MS);
    const animaciones = el.querySelector('.splash-barra i')?.getAnimations() ?? [];
    let seguro;
    if (!animaciones.length || animaciones.every((a) => a.playState === 'finished')) abrir();
    else { Promise.all(animaciones.map((a) => a.finished)).then(abrir, abrir); seguro = setTimeout(() => el.classList.add("listo"), 12000); }
    return () => clearTimeout(seguro);
  }, []);
  return null;
}
