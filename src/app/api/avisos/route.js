import { guardarDispositivo } from '@/app/avisos';

export const dynamic = 'force-dynamic';

// Lo llama el trabajador de avisos (sw.js) cuando el navegador cambia la suscripción por su cuenta, para no perder los avisos.
export async function POST(request) {
  let cuerpo;
  try { cuerpo = await request.json(); } catch { return new Response(null, { status: 400 }); }
  return new Response(null, { status: (await guardarDispositivo(cuerpo)) ? 204 : 400, headers: { 'Cache-Control': 'no-store' } });
}
