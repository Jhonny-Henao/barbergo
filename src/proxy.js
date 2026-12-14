import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

// Refresca la sesión en las rutas privadas. Los permisos se validan en cada página y acción.
export async function proxy(request) {
  let respuesta = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getClaims();
  return respuesta;
}

export const config = { matcher: ['/panel', '/super/:path*', '/admin/:path*', '/barbero/:path*'] };
