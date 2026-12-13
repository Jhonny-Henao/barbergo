import { redirect } from 'next/navigation';
import { sesion } from '@/lib/sesion';
import { salir } from '@/app/login/acciones';

export default async function Panel() {
  const { perfil, miembro } = await sesion();
  if (perfil?.es_superadmin) redirect('/super');
  if (miembro?.rol === 'admin') redirect('/admin');
  if (miembro) redirect('/barbero');
  return (
    <form action={salir} className="card mx-auto mt-16 max-w-sm">
      <p className="mb-3">Tu usuario no tiene una barbería activa. Habla con el administrador.</p>
      <button className="btn-2">Salir</button>
    </form>
  );
}
