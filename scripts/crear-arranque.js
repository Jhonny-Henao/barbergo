// Genera las imágenes de arranque del iPhone en public/arranque. Solo hace falta repetirlo si cambia el logo.
// Uso:  node scripts/crear-arranque.js      (necesita Playwright con Chromium instalado en el equipo)
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { PANTALLAS } from '../src/lib/arranque.js';

// Playwright no es parte del proyecto: se usa el que ya tengas instalado en el equipo (npm i -g playwright).
const { chromium } = createRequire(import.meta.url)('playwright');
const logo = `data:image/png;base64,${readFileSync('public/icono-192.png').toString('base64')}`;
const fuente = `data:font/woff2;base64,${readFileSync('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2').toString('base64')}`;
mkdirSync('public/arranque', { recursive: true });

const navegador = await chromium.launch();
for (const [ancho, alto, escala] of PANTALLAS) {
  const pagina = await navegador.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: escala });
  await pagina.setContent(`<style>
    @font-face { font-family: B; font-weight: 700; src: url(${fuente}); }
    html,body { margin:0; height:100%; background:#171718; }
    body { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:${ancho * 0.07}px; }
    .m { display:flex; align-items:center; gap:${ancho * 0.035}px; }
    .m img { width:${ancho * 0.16}px; height:${ancho * 0.16}px; border-radius:${ancho * 0.04}px; }
    .m span { font:700 ${ancho * 0.13}px/1 B, sans-serif; color:#f4f4f5; letter-spacing:.005em; }
    .b { width:${ancho * 0.33}px; height:${Math.max(4, ancho * 0.012)}px; border-radius:99px; background:#2c2c2f; overflow:hidden; }
    .b i { display:block; width:42%; height:100%; margin-left:6%; border-radius:99px; background:#ea8a2e; }
  </style><div class="m"><img src="${logo}"><span>BarberGo</span></div><div class="b"><i></i></div>`);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.screenshot({ path: `public/arranque/iphone-${ancho * escala}x${alto * escala}.png` });
  await pagina.close();
}
await navegador.close();
console.log(`${PANTALLAS.length} imágenes creadas en public/arranque`);
