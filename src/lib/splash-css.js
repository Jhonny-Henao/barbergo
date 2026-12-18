// Estilos de la pantalla de arranque. Van dentro del HTML (no en el archivo de estilos) para que se pinten
// en cuanto llega la primera respuesta, sin esperar a que se descargue el CSS: así se reduce el rato en negro al abrir la app.
// Solo se ve cuando la app está instalada (display-mode: standalone). La barra se llena en DURACION_BARRA.
export const DURACION_BARRA = '4.5s';
export const DURACION_BARRA_RAPIDA = '.6s';   // recargas dentro de la misma sesión

export const CSS_ARRANQUE = `
#splash{display:none;position:fixed;inset:0;z-index:9999;flex-direction:column;align-items:center;justify-content:center;gap:28px;background:#171718;color:#f4f4f5;transition:opacity .45s ease,visibility .45s ease}
@media (display-mode:standalone){html,body{background:#171718}#splash{display:flex}}
#splash.listo{opacity:0;visibility:hidden;pointer-events:none}
#splash .splash-marca{display:flex;align-items:center;gap:14px}
#splash .splash-marca img{width:64px;height:64px;border-radius:16px;animation:splash-pulso 1.8s ease-in-out infinite}
#splash .splash-marca span{font-size:2.6rem;line-height:1;font-weight:700;font-family:'Barlow Condensed',ui-sans-serif,system-ui,sans-serif}
#splash .splash-barra{width:176px;height:5px;border-radius:999px;overflow:hidden;background:#2c2c2f}
#splash .splash-barra i{display:block;width:100%;height:100%;border-radius:999px;background:#ea8a2e;transform-origin:left;animation:splash-llena ${DURACION_BARRA} cubic-bezier(.4,.1,.3,1) both}
#splash.rapido .splash-barra i{animation-duration:${DURACION_BARRA_RAPIDA}}
#splash .splash-frase{margin:-6px 0 0;font-size:.875rem;color:#9d9da8;letter-spacing:.02em;font-family:system-ui,sans-serif;animation:splash-entra .6s .2s both}
@keyframes splash-entra{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes splash-pulso{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(234,138,46,.45)}50%{transform:scale(1.06);box-shadow:0 0 0 14px rgba(234,138,46,0)}}
@keyframes splash-llena{from{transform:scaleX(.02)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){#splash *{animation:none!important}#splash{transition:none}}
`;
