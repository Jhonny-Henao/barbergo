import '@fontsource-variable/inter';
import '@fontsource/barlow-condensed/700.css';
import './globals.css';

export const metadata = { title: 'BarberGo', description: 'Reservas y gestión para barberías', appleWebApp: { capable: true, title: 'BarberGo', statusBarStyle: 'black-translucent' } };
export const viewport = { width: 'device-width', initialScale: 1 };

// Aplica el tema antes de pintar para que no parpadee. Oscuro por defecto.
const tema = `try{if(localStorage.getItem('tema')!=='claro')document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')}`;

export default function Layout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: tema }} /></head>
      <body>{children}</body>
    </html>
  );
}
