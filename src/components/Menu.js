'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, CalendarDays, Users, Scissors, Clock, Contact, Wallet, Receipt, UserRound, Store, Menu as IconoMenu, X, LogOut, Zap } from 'lucide-react';
import { salir } from '@/app/login/acciones';
import { BotonTema } from './cliente';

const ICONOS = { resumen: LayoutDashboard, citas: CalendarDays, barberos: Users, servicios: Scissors, horarios: Clock,
  clientes: Contact, liquidaciones: Wallet, gastos: Receipt, cuenta: UserRound, barberias: Store, agenda: CalendarDays };

export function Marco({ grupos, negocio, usuario, rol, children }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const actual = grupos.flatMap((g) => g.enlaces).find((e) => e.href === ruta);

  return (
    <div className="min-h-screen lg:pl-64">
      {abierto && <button type="button" aria-label="Cerrar menú" className="fixed inset-0 z-20 bg-black/60 lg:hidden" onClick={() => setAbierto(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-borde bg-panel lg:visible lg:translate-x-0 ${abierto ? '' : 'invisible -translate-x-full'}`}>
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
                const activo = href === ruta;
                return (
                  <Link key={href} href={href} onClick={() => setAbierto(false)} aria-current={activo ? 'page' : undefined}
                    className={`mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${activo ? 'bg-acento-tinte text-acento' : 'text-suave hover:bg-panel-2 hover:text-texto'}`}>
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
          <form action={salir}><button className="text-suave hover:text-texto" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} /></button></form>
        </div>
      </aside>
      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-borde bg-fondo/95 px-4 backdrop-blur lg:px-8">
        <button type="button" className="btn-2 !px-2.5 lg:hidden" onClick={() => setAbierto(true)} aria-label="Abrir menú"><IconoMenu size={18} /></button>
        <p className="truncate text-sm text-suave">Panel<span className="mx-2">/</span><span className="font-medium text-acento">{actual?.texto}</span></p>
        <div className="ml-auto"><BotonTema /></div>
      </header>
      <main className="mx-auto max-w-6xl p-4 lg:p-8">{children}</main>
    </div>
  );
}
