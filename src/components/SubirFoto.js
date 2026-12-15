'use client';
import { useState, useTransition } from 'react';
import { Camera } from 'lucide-react';
import { Avatar } from './Avatar';
import { Girando } from './cliente';

// Recorta al centro y reduce la foto antes de enviarla (pesa poco y carga rápido).
async function preparar(archivo, lado = 640) {
  const imagen = await createImageBitmap(archivo);
  const corte = Math.min(imagen.width, imagen.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = Math.min(lado, corte);
  lienzo.getContext('2d').drawImage(imagen, (imagen.width - corte) / 2, (imagen.height - corte) / 2, corte, corte, 0, 0, lienzo.width, lienzo.height);
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal()), 'image/jpeg', 0.82));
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
