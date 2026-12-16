import { CalendarCheck, Wallet, ChartColumn } from 'lucide-react';
import { entrar } from './acciones';
import { Aviso, Campo } from '@/components/ui';
import { BotonTema, CampoClave, Enviar } from '@/components/cliente';

function Marca({ className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img src="/icono-192.png" alt="" width="44" height="44" className="h-11 w-11 rounded-xl" />
      <span className="titular text-3xl tracking-wide">BarberGo</span>
    </div>
  );
}

export default async function Login({ searchParams }) {
  const { error } = await searchParams;
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-[#1d1d1f] p-12 text-white lg:flex">
        <Marca />
        <div>
          <div className="franja mb-8 h-3 w-40 rounded-full" />
          <p className="max-w-md text-4xl font-bold leading-tight">Menos chats. Más sillas ocupadas.</p>
          <ul className="mt-8 space-y-4 text-zinc-300">
            <li className="flex gap-3"><CalendarCheck className="text-[#ea8a2e]" />Reservas sin turnos cruzados</li>
            <li className="flex gap-3"><Wallet className="text-[#ea8a2e]" />Cuentas claras con cada barbero</li>
            <li className="flex gap-3"><ChartColumn className="text-[#ea8a2e]" />Ingresos y gastos a la vista</li>
          </ul>
        </div>
        <p className="text-sm text-zinc-500">Hecho en Antioquia</p>
      </div>
      <div className="flex flex-col p-5">
        <div className="flex items-center justify-between">
          <Marca className="lg:invisible" />
          <BotonTema />
        </div>
        <form action={entrar} className="m-auto w-full max-w-sm space-y-4">
          <div className="franja h-2 w-24 rounded-full lg:hidden" />
          <div><h1 className="text-3xl font-bold tracking-tight">Ingresar</h1><p className="mt-1 text-sm text-suave">Usa el correo que te dio tu barbería.</p><p className="mt-3 text-sm font-semibold lg:hidden">Menos chats. Más sillas ocupadas.</p></div>
          <Aviso error={error} />
          <Campo etiqueta="Correo" name="correo" type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com" />
          <CampoClave etiqueta="Contraseña" name="clave" autoComplete="current-password" />
          <Enviar className="btn w-full">Entrar</Enviar>
          <p className="text-center text-sm text-suave">¿Olvidaste tu contraseña? Pídele una nueva al administrador.</p>
        </form>
      </div>
    </div>
  );
}
