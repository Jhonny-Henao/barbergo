import { CalendarCheck, Wallet, ChartColumn } from 'lucide-react';
import { entrar } from './acciones';
import { Aviso, Campo } from '@/components/ui';
import { BotonTema, CampoClave, Enviar } from '@/components/cliente';
import { Maquina } from '@/components/Ilustracion';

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
          <p className="titular max-w-md text-6xl leading-[1.02]">Tu barbería.<br /><span className="text-[#ea8a2e]">Tu negocio.</span><br />Todo bajo control.</p>
          <p className="mt-5 max-w-md text-zinc-400">Administra citas, clientes, barberos y finanzas desde una sola plataforma.</p>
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
        {/* Solo en celular: portada con la máquina, para que la pantalla no quede vacía. */}
        <section className="relative mt-4 flex min-h-[15rem] items-center overflow-hidden rounded-2xl bg-[#1d1d1f] p-5 text-white lg:hidden" aria-label="BarberGo">
          <div className="franja absolute inset-x-0 top-0 h-1.5" />
          <div className="relative z-10 w-[58%]">
            <p className="titular text-[1.7rem] leading-[1.08]">Tu barbería.<br /><span className="text-[#ea8a2e]">Tu negocio.</span><br />Todo bajo control.</p>
            <p className="mt-2 text-[13px] leading-snug text-zinc-400">Administra citas, clientes, barberos y finanzas desde una sola plataforma.</p>
          </div>
          <Maquina className="absolute inset-y-0 right-0 h-full w-auto" />
        </section>
        <form action={entrar} className="mx-auto mt-6 w-full max-w-sm space-y-4 lg:m-auto">
          <div><h1 className="text-3xl font-bold tracking-tight">Ingresar</h1><p className="mt-1 text-sm text-suave">Accede al panel de administración de tu barbería.</p></div>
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
