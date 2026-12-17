// Imágenes que el iPhone muestra mientras abre la app instalada (en vez de la pantalla negra). Una por tamaño de pantalla.
// Se generan con scripts/crear-arranque.js y viven en public/arranque.
export const PANTALLAS = [
  [440, 956, 3], [402, 874, 3], [430, 932, 3], [393, 852, 3], [428, 926, 3], [390, 844, 3],
  [375, 812, 3], [414, 896, 3], [414, 896, 2], [360, 780, 3], [414, 736, 3], [375, 667, 2],
];

export const imagenesArranque = PANTALLAS.map(([ancho, alto, escala]) => ({
  url: `/arranque/iphone-${ancho * escala}x${alto * escala}.png`,
  media: `(device-width: ${ancho}px) and (device-height: ${alto}px) and (-webkit-device-pixel-ratio: ${escala}) and (orientation: portrait)`,
}));
