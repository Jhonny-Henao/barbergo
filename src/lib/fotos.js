import 'server-only';
import { clienteAdmin } from './supabase/admin.js';

const CUBO = 'fotos';
const MAXIMO = 500 * 1024;

/** Guarda un JPG ya recortado por el navegador y devuelve su dirección pública. */
export async function guardarFoto(archivo, carpeta, nombre, anterior) {
  if (!archivo?.arrayBuffer || archivo.size === 0 || archivo.size > MAXIMO) throw new Error('La foto no es válida o pesa demasiado');
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) throw new Error('La foto debe ser una imagen JPG');

  const db = clienteAdmin();
  // Crea el espacio de fotos la primera vez; si ya existe, el error se ignora.
  await db.storage.createBucket(CUBO, { public: true, fileSizeLimit: MAXIMO, allowedMimeTypes: ['image/jpeg'] });
  const ruta = `${carpeta}/${nombre}-${Date.now()}.jpg`;
  const { error } = await db.storage.from(CUBO).upload(ruta, bytes, { contentType: 'image/jpeg', cacheControl: '31536000' })  // el nombre cambia con cada foto: el navegador puede guardarla un año;
  if (error) throw new Error('No se pudo guardar la foto');

  const vieja = anterior?.split(`/${CUBO}/`)[1];
  if (vieja?.startsWith(`${carpeta}/`)) await db.storage.from(CUBO).remove([vieja]);
  return db.storage.from(CUBO).getPublicUrl(ruta).data.publicUrl;
}
