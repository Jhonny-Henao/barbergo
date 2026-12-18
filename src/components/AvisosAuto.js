'use client';
import { useEffect } from 'react';
import { guardarDispositivo } from '@/app/avisos';
import { sincronizarDispositivo } from '@/lib/avisos-cliente';

/** Mantiene los avisos encendidos sin que la persona tenga que hacer nada: en cada pantalla del panel, si ya dio el permiso,
 *  deja este dispositivo suscrito y a nombre de quien entró. (El permiso se pide una sola vez, en "Mi agenda".) */
export function AvisosAuto({ clave }) {
  useEffect(() => { sincronizarDispositivo(clave, guardarDispositivo).catch(() => {}); }, [clave]);
  return null;
}
