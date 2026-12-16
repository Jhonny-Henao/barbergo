'use client';
import { useState, useTransition } from 'react';
import { Camera } from 'lucide-react';
import { Avatar } from './Avatar';
import { Girando } from './cliente';

const LADO = 640;                 // píxeles del lado: de sobra para una foto de perfil o un logo
const OBJETIVO = 150 * 1024;      // se busca que pese 150 KB o menos (el servidor acepta hasta 500 KB)

// Recorta al centro, reduce y comprime la foto en el navegador antes de enviarla: una foto de celular de 5 MB termina en unos 50 a 150 KB.
async function preparar(archivo, lado = LADO) {
  const imagen = await createImageBitmap(archivo);
  const corte = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = Math.min(lado, corte);
  const pincel = lienzo.getContext('2d');
  pincel.fillStyle = '#fff';      // un logo con fondo transparente no debe quedar negro al pasar a JPG
  pincel.fillRect(0, 0, lienzo.width, lienzo.height);
  pincel.drawImage(imagen, (imagen.width - corte) / 2, (imagen.height - corte) / 2, corte, corte, 0, 0, lienzo.width, lienzo.height);
  imagen.close?.();
  const aBlob = (calidad) => new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal()), 'image/jpeg', calidad));
  let blob;
  for (const calidad of [0.82, 0.72, 0.62, 0.5]) {   // baja la calidad solo si todavía pesa de más
    blob = await aBlob(calidad);
    if (blob.size <= OBJETIVO) break;
  }
  return blob;
}

export function SubirFoto({ accion, id, nombre, foto, texto = 'Cambiar foto' }) {
  const [enviando, iniciar] = useTransition();
  const [error, setError] = useState('');

  function elegir(e) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    setError('');
    iniciar(async () => {
      try {
        const datos = new FormData();
        if (id) datos.set('id', id);
        datos.set('foto', await preparar(archivo), 'foto.jpg');
        const r = await accion(datos);
        if (r?.error) setError(r.error);
      } catch { setError('No se pudo subir esa imagen. Prueba con otra.'); }
    });
  }

  return (
    <div className="flex items-center gap-3">
      <Avatar nombre={nombre} foto={foto} className="h-16 w-16 rounded-full" />
      <div>
        <label className={`btn-2 ${enviando ? 'pointer-events-none opacity-60' : ''}`}>
          {enviando ? <Girando /> : <Camera size={16} />}{texto}
          <input type="file" accept="image/*" onChange={elegir} className="sr-only" disabled={enviando} />
        </label>
        {error && <p role="alert" className="mt-1 text-sm text-mal">{error}</p>}
      </div>
    </div>
  );
}
