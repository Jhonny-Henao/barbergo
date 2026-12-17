'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, CalendarDays, Users, Scissors, Clock, Contact, Wallet, Receipt, UserRound, Store, Menu as IconoMenu, X, LogOut, Zap } from 'lucide-react';
import { salir } from '@/app/login/acciones';
import { BotonTema, BotonSalir } from './cliente';

const ICONOS = { resumen: LayoutDashboard, citas: CalendarDays, barberos: Users, servicios: Scissors, horarios: Clock,
  clientes: Contact, liquidaciones: Wallet, gastos: Receipt, cuenta: UserRound, barberias: Store, agenda: CalendarDays };

export function Marco({ grupos, negocio, usuario, rol, children }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [destino, setDestino] = useState(null);          // enlace tocado mientras la pantalla nueva llega
  const actual = grupos.flatMap((g) => g.enlaces).find((e) => e.href === (destino ?? ruta));
  useEffect(() => { setDestino(null); }, [ruta]);          // llegó: se apaga la barra de carga
  useEffect(() => {                                        // por si la red falla, la barra no queda encendida
    if (!destino) return;
    const t = setTimeout(() => setDestino(null), 15000);
    return () => clearTimeout(t);
  }, [destino]);

  return (
    <div className="min-h-screen lg:pl-64">
      <button type="button" aria-label="Cerrar menú" tabIndex={abierto ? 0 : -1} onClick={() => setAbierto(false)}
        className={`fixed inset-0 z-20 bg-black/60 transition-opacity duration-300 motion-reduce:transition-none lg:hidden ${abierto ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-borde bg-panel transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none lg:visible lg:translate-x-0 ${abierto ? 'shadow-2xl' : 'invisible -translate-x-full'}`}>
        <div className="flex items-center gap-3 border-b border-borde p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-acento text-sobre-acento"><Zap size={20} /></span>
          <div className="min-w-0"><p className="text-xs text-suave">BarberGo</p><p className="truncate font-bold">{negocio}</p></div>
          <button type="button" className="ml-auto lg:hidden" onClick={() => setAbierto(false)} aria-label="Cerrar menú"><X size={20} /></button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          {grupos.map((g) => (
            <div key={g.titulo}>
              <p className="mb-1.5 px-3 text-xs font-semibold text-suave">{g.titulo}</p>
              {g.enlaces.map(({ href, texto, icono }) => {
                const Icono = ICONOS[icono];
                const activo = href === (destino ?? ruta);
                return (
                  <Link key={href} href={href} aria-current={activo ? 'page' : undefined}
                    onClick={() => { setAbierto(false); if (href !== ruta) setDestino(href); }}
                    className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${activo ? 'bg-acento-tinte text-acento' : 'text-suave hover:bg-panel-2 hover:text-texto'}`}>
                    <Icono size={18} />{texto}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-3 border-t border-borde p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-acento text-sm font-bold text-sobre-acento">{usuario.slice(0, 2).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{usuario}</p><p className="text-xs text-suave">{rol}</p></div>
          <form action={salir}><BotonSalir><LogOut size={18} /></BotonSalir></form>
        </div>
      </aside>
      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-borde bg-fondo/95 px-4 backdrop-blur lg:px-8">
        <button type="button" className="btn-2 !px-2.5 lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú"><IconoMenu size={18} /></button>
        <p className="truncate text-sm text-suave">Panel<span className="mx-2">/</span><span className="font-medium text-acento">{actual?.texto}</span></p>
        <div className="ml-auto"><BotonTema /></div>
        <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden transition-opacity duration-200 ${destino ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true"><div className="barra-nav" /></div>
      </header>
      <main className="mx-auto max-w-6xl p-4 lg:p-8">{children}</main>
    </div>
  );
}
