'use client';
import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Moon, Sun, Copy, Check, Eye, EyeOff } from 'lucide-react';

export function BotonTema() {
  function cambiar() {
    const oscuro = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('tema', oscuro ? 'oscuro' : 'claro'); } catch { /* modo privado */ }
  }
  return (
    <button type="button" onClick={cambiar} className="btn-2 !px-2.5" aria-label="Cambiar entre modo claro y oscuro">
      <Sun size={18} className="hidden dark:block" /><Moon size={18} className="dark:hidden" />
    </button>
  );
}

/** Botón de formulario que se bloquea mientras envía (evita dobles registros). */
export function Enviar({ children, className = 'btn', ...props }) {
  const { pending } = useFormStatus();
  return <button {...props} className={className} disabled={pending}>{pending ? 'Un momento…' : children}</button>;
}

export function CampoClave({ etiqueta, ...props }) {
  const [ver, setVer] = useState(false);
  return (
    <label>{etiqueta}
      <span className="relative mt-1.5 block">
        <input required {...props} type={ver ? 'text' : 'password'} className="pr-11" />
        <button type="button" onClick={() => setVer(!ver)} className="absolute inset-y-0 right-0 px-3 text-suave" aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
          {ver ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </span>
    </label>
  );
}

export function Copiar({ ruta }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(`¡Hola! Reserva tu turno aquí: ${window.location.origin}${ruta}`);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch { /* sin permiso de portapapeles */ }
  }
  return <button type="button" onClick={copiar} className="btn">{copiado ? <Check size={16} /> : <Copy size={16} />}{copiado ? 'Copiado' : 'Copiar mensaje'}</button>;
}
