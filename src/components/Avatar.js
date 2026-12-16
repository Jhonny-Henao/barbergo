/** Foto de una persona o sus iniciales. */
export function Avatar({ nombre = '', foto, className = 'h-12 w-12 rounded-full' }) {
  const iniciales = nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return foto
    ? <img src={foto} alt="" loading="lazy" decoding="async" className={`shrink-0 object-cover ${className}`} />
    : <span aria-hidden="true" className={`titular grid shrink-0 place-items-center bg-panel-2 text-lg text-suave ${className}`}>{iniciales}</span>;
}
