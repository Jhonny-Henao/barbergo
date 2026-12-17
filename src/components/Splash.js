'use client';
import { useEffect } from 'react';

const PRIMERA_VEZ_MS = 2600;   // al abrir la app: que la animación se luzca
const DESPUES_MS = 700;        // en las recargas siguientes de la misma sesión (por ejemplo, al volver del ingreso)

/** Quita la pantalla de arranque cuando la app ya está lista. El dibujo en sí (#splash) viene en el HTML, para que aparezca de inmediato. */
export function Splash() {
  useEffect(() => {
    const el = document.getElementById('splash');
    if (!el) return;
    let visto = false;
    try { visto = sessionStorage.getItem('splash') === '1'; sessionStorage.setItem('splash', '1'); } catch { /* sin almacenamiento: se muestra completa */ }
    const espera = Math.max(0, (visto ? DESPUES_MS : PRIMERA_VEZ_MS) - performance.now());
    const t = setTimeout(() => el.classList.add('listo'), espera);
    return () => clearTimeout(t);
  }, []);
  return null;
}
