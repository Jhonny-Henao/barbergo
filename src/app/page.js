import Link from 'next/link';
import { BotonTema } from '@/components/cliente';

export default function Inicio() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between p-5"><p className="text-lg font-bold">BarberGo</p><BotonTema /></header>
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-start justify-center p-6">
        <div className="franja mb-8 h-3 w-40 rounded-full" />
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Tu barbería, con los turnos y las cuentas en orden.</h1>
        <p className="mt-4 text-suave">Reservas por link, agenda por barbero, liquidaciones y estadísticas.</p>
        <Link href="/login" className="btn mt-8">Ingresar al panel</Link>
      </main>
    </div>
  );
}
