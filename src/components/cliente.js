'use client';
import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { useLinkStatus } from 'next/link';
import { Moon, Sun, Copy, Check, Eye, EyeOff, LoaderCircle } from 'lucide-react';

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
  const { pending, data } = useFormStatus();
  // Con varios botones en el formulario, solo gira el que se oprimió.
  const esEste = pending && (!props.name || data?.get(props.name) === props.value);
  return (
    <button {...props} className={className} disabled={pending} aria-busy={esEste}>
      {esEste && <Girando />}{children}
    </button>
  );
}

export function Girando({ tam = 16 }) {
  return <LoaderCircle size={tam} className="shrink-0 animate-spin" aria-hidden="true" />;
}

/** Va DENTRO de un <Link>: gira mientras la página nueva llega. */
export function CargandoEnlace() {
  const { pending } = useLinkStatus();
  return pending ? <Girando tam={14} /> : null;
}

// Al salir, este dispositivo deja de recibir los avisos de quien salió.
function apagarAvisos() {
  navigator.serviceWorker?.getRegistration()
    .then((r) => r?.pushManager?.getSubscription()).then((s) => s?.unsubscribe()).catch(() => {});
}

export function BotonSalir({ children }) {
  const { pending } = useFormStatus();
  return (
    <button className="text-suave hover:text-texto" disabled={pending} onClick={apagarAvisos} aria-label="Cerrar sesión" title="Cerrar sesión">
      {pending ? <Girando tam={18} /> : children}
    </button>
  );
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

const conPuntos = (digitos) => digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Campo de dinero: mientras se escribe muestra 100.000, pero envía al servidor solo los dígitos (100000) con el mismo `name`. */
export function InputPesos({ name, defaultValue, min, required = true, className, placeholder, 'aria-label': etiqueta, id }) {
  const inicial = String(defaultValue ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const [digitos, setDigitos] = useState(inicial);
  const referencia = (el) => { if (el) el.setCustomValidity(digitos !== '' && min != null && Number(digitos) < Number(min) ? `El mínimo es ${conPuntos(String(min))}` : ''); };
  return (
    <>
      <input ref={referencia} id={id} type="text" inputMode="numeric" autoComplete="off" required={required} className={className} placeholder={placeholder} aria-label={etiqueta}
        value={conPuntos(digitos)} onChange={(e) => setDigitos(e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12))} />
      <input type="hidden" name={name} value={digitos} />
    </>
  );
}
