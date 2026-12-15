import Link from 'next/link';

export const metadata = { title: 'Tratamiento de datos · BarberGo' };

// BORRADOR: antes de cobrar a barberías, hazlo revisar por un abogado.
export default function Privacidad() {
  const correo = process.env.NEXT_PUBLIC_CORREO_CONTACTO;
  const bloques = [
    ['Quién responde por tus datos', 'La barbería donde reservas es la responsable. BarberGo presta el software y trata los datos por encargo de ella.'],
    ['Qué se guarda', 'Tu nombre, tu número de celular y el historial de tus citas (servicio, fecha, barbero y valor).'],
    ['Para qué se usan', 'Para agendar, cambiar o cancelar tu cita, avisarte sobre ella y llevar las cuentas de la barbería.'],
    ['Dónde se guardan', 'En proveedores de base de datos y alojamiento cuyos servidores pueden estar fuera de Colombia.'],
    ['Cookie de reserva', 'Si reservas, este dispositivo recuerda tu nombre, tu celular y tus citas para mostrártelas en “Mis citas”. Puedes borrarlo con el botón “No soy…” de la página de reserva.'],
    ['Tus derechos', 'Según la Ley 1581 de 2012 puedes conocer, actualizar, corregir y pedir que se borren tus datos, y retirar tu autorización.'],
  ];
  return (
    <main className="mx-auto max-w-2xl space-y-5 p-6">
      <h1 className="text-2xl font-bold">Tratamiento de datos personales</h1>
      {bloques.map(([titulo, texto]) => (
        <section key={titulo}><h2 className="font-semibold">{titulo}</h2><p className="mt-1 text-suave">{texto}</p></section>
      ))}
      <section>
        <h2 className="font-semibold">Cómo ejercerlos</h2>
        <p className="mt-1 text-suave">Escribe a la barbería donde reservaste{correo ? ` o a ${correo}` : ''}.</p>
      </section>
      <Link href="/" className="underline">Volver al inicio</Link>
    </main>
  );
}
