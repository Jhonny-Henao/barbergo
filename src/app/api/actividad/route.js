// El navegador avisa aquí que la persona sigue usando la app (la marca de actividad la actualiza proxy.js).
export const dynamic = 'force-dynamic';
export function POST() { return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } }); }
