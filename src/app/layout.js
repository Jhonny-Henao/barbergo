import '@fontsource-variable/inter';
import '@fontsource/barlow-condensed/700.css';
import './globals.css';
import { Splash } from '@/components/Splash';
import { imagenesArranque } from '@/lib/arranque';
import { CSS_ARRANQUE } from '@/lib/splash-css';

export const metadata = { title: 'BarberGo', description: 'Reservas y gestión para barberías', appleWebApp: { capable: true, title: 'BarberGo', statusBarStyle: 'black-translucent', startupImage: imagenesArranque } };
export const viewport = { width: 'device-width', initialScale: 1 };

// Aplica el tema antes de pintar para que no parpadee. Oscuro por defecto.
const tema = `try{if(localStorage.getItem('tema')!=='claro')document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')}`;

export default function Layout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: CSS_ARRANQUE }} />
        <script dangerouslySetInnerHTML={{ __html: tema }} />
      </head>
      <body>
        <div id="splash" aria-hidden="true">
          <div className="splash-marca"><img src="/icono-192.png" alt="" /><span className="titular">BarberGo</span></div>
          <div className="splash-barra"><i /></div>
          <p className="splash-frase">Tu barbería. Tu negocio. Todo bajo control.</p>
        </div>
        <Splash />
        {children}
      </body>
    </html>
  );
}
