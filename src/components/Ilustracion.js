/** Dibujo de una máquina de cortar (cortapelo) con la franja de barbería. Es un SVG propio: no pesa y no pide imágenes. */
export function Maquina({ className = '' }) {
  return (
    <svg viewBox="0 0 220 210" className={className} role="img" aria-label="Máquina de cortar cabello">
      <defs>
        <linearGradient id="m-cuerpo" x1="0" x2="1"><stop offset="0" stopColor="#3c3c41" /><stop offset=".55" stopColor="#2a2a2d" /><stop offset="1" stopColor="#1f1f22" /></linearGradient>
        <linearGradient id="m-cuchilla" x1="0" x2="1"><stop offset="0" stopColor="#f4f4f5" /><stop offset="1" stopColor="#a1a1aa" /></linearGradient>
        <radialGradient id="m-brillo" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ea8a2e" stopOpacity=".35" /><stop offset="1" stopColor="#ea8a2e" stopOpacity="0" /></radialGradient>
        <pattern id="m-franja" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="30" fill="#ea8a2e" /><rect x="10" width="10" height="30" fill="#f4f4f5" /><rect x="20" width="10" height="30" fill="#2a2a2d" />
        </pattern>
      </defs>
      <circle cx="150" cy="108" r="100" fill="url(#m-brillo)" />
      {/* cinta de barbería detrás de la máquina */}
      <g transform="rotate(-38 120 170)"><rect x="40" y="162" width="150" height="14" rx="7" fill="url(#m-franja)" opacity=".95" /></g>
      {/* máquina */}
      <g transform="translate(142 112) rotate(22) scale(.9)">
        <rect x="-34" y="-112" width="68" height="10" rx="2" fill="url(#m-cuchilla)" />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={-33 + i * 7.6} y="-120" width="4.4" height="9" rx="1.5" fill="#d4d4d8" />)}
        <rect x="-30" y="-100" width="60" height="22" rx="3" fill="#8b8b94" />
        <rect x="-30" y="-100" width="60" height="6" rx="3" fill="#c9c9d0" opacity=".7" />
        <path d="M-40 -78 H40 V-40 Q40 -34 34 -34 H-34 Q-40 -34 -40 -40 Z" fill="#3a3a3f" />
        <rect x="-40" y="-56" width="80" height="7" fill="#ea8a2e" />
        <path d="M-38 -34 H38 L33 62 Q32 74 20 74 H-20 Q-32 74 -33 62 Z" fill="url(#m-cuerpo)" stroke="#45454b" strokeWidth="1.5" />
        <rect x="-26" y="-26" width="5" height="84" rx="2.5" fill="#fff" opacity=".09" />
        <rect x="-9" y="-22" width="18" height="30" rx="9" fill="#151517" stroke="#45454b" />
        <circle cx="0" cy="-9" r="5.5" fill="#ea8a2e" />
        <polygon points="5,16 -9,36 -1,36 -5,50 9,30 1,30" fill="#ea8a2e" transform="translate(0 6)" />
        {[48, 55, 62].map((y) => <line key={y} x1="-18" x2="18" y1={y} y2={y} stroke="#4c4c53" strokeWidth="2" strokeLinecap="round" />)}
      </g>
      {/* destellos */}
      {[[96, 24, 8], [206, 160, 7], [112, 196, 5]].map(([x, y, r], i) => (
        <path key={i} d={`M${x} ${y - r} L${x + r * .28} ${y - r * .28} L${x + r} ${y} L${x + r * .28} ${y + r * .28} L${x} ${y + r} L${x - r * .28} ${y + r * .28} L${x - r} ${y} L${x - r * .28} ${y - r * .28} Z`} fill="#ea8a2e" opacity=".9" />
      ))}
    </svg>
  );
}
