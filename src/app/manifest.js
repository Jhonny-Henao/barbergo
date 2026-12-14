export default function manifest() {
  return {
    name: 'BarberGo', short_name: 'BarberGo', description: 'Reservas y gestión para barberías',
    start_url: '/panel', scope: '/', display: 'standalone', background_color: '#171718', theme_color: '#171718',
    icons: [
      { src: '/icono-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icono-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
