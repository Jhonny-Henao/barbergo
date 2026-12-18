import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import {
  COOKIE_ACTIVIDAD, MENSAJE_INACTIVIDAD, debeRefrescar, esCookieDeSesion, limiteInactividadMs, opcionesMarca, sesionExpirada,
} from '@/lib/inactividad';

const PRODUCCION = process.env.NODE_ENV === 'production';

// Refresca la sesión en las rutas privadas. Solo la cierra por inactividad si se configuró INACTIVIDAD_HORAS (por defecto, nunca).
// Los permisos se siguen validando en cada página y acción.
export async function proxy(request) {
  const ahora = Date.now();
  const limite = limiteInactividadMs(process.env.INACTIVIDAD_HORAS);
  const hayAcceso = request.cookies.getAll().some((c) => esCookieDeSesion(c.name));
  const ultima = request.cookies.get(COOKIE_ACTIVIDAD)?.value;

  let respuesta = NextResponse.next({ request });
  const pendientes = [];       // cookies que Supabase quiere escribir
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        pendientes.splice(0, pendientes.length, ...lista);
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });

  if (!hayAcceso) {
    if (ultima) respuesta.cookies.delete(COOKIE_ACTIVIDAD);
    return respuesta;
  }

  if (sesionExpirada(ultima, ahora, limite)) {
    // Cierra solo ESTE dispositivo (scope local) y manda al ingreso con el motivo.
    await supabase.auth.signOut({ scope: 'local' });
    const destino = request.nextUrl.clone();
    destino.pathname = '/login'; destino.search = `?error=${encodeURIComponent(MENSAJE_INACTIVIDAD)}`;
    const salida = NextResponse.redirect(destino, 303);
    pendientes.forEach(({ name, value, options }) => salida.cookies.set(name, value, options));
    request.cookies.getAll().filter((c) => esCookieDeSesion(c.name)).forEach((c) => salida.cookies.delete(c.name));
    salida.cookies.delete(COOKIE_ACTIVIDAD);
    return salida;
  }

  await supabase.auth.getClaims();
  // Una página abierta y quieta no hace peticiones sola, así que cada petición cuenta como actividad.
  if (!limite) { if (ultima) respuesta.cookies.delete(COOKIE_ACTIVIDAD); }       // apagado: sin marca
  else if (debeRefrescar(ultima, ahora)) respuesta.cookies.set(COOKIE_ACTIVIDAD, String(ahora), opcionesMarca(PRODUCCION));
  return respuesta;
}

export const config = { matcher: ['/panel', '/cuenta/:path*', '/super/:path*', '/admin/:path*', '/barbero/:path*', '/api/actividad', '/api/avisos'] };
