import { sesion } from '@/lib/sesion';
import { Marco } from './Menu';
import { Inactividad } from './Inactividad';
import { AvisosAuto } from './AvisosAuto';
import { limiteInactividadMs } from '@/lib/inactividad';
import { pushListo } from '@/lib/push';

const e = (href, texto, icono) => ({ href, texto, icono });

/** Marco común de las páginas privadas. El menú depende del rol (los permisos se validan en cada página). */
export async function Panel({ children }) {
  const { perfil, miembro } = await sesion();
  const limite = limiteInactividadMs(process.env.INACTIVIDAD_HORAS);
  let grupos;
  let negocio = miembro?.barberias.nombre ?? 'BarberGo';
  let rol = 'Barbero';
  if (perfil?.es_superadmin) {
    negocio = 'Plataforma'; rol = 'Admin principal';
    grupos = [{ titulo: 'Plataforma', enlaces: [e('/super', 'Barberías', 'barberias')] }];
  } else if (miembro?.rol === 'admin') {
    rol = 'Admin de barbería';
    grupos = [
      { titulo: 'Principal', enlaces: [e('/admin', 'Resumen', 'resumen'), e('/admin/citas', 'Citas', 'citas'), e('/barbero', 'Mi agenda', 'agenda'), e('/admin/clientes', 'Clientes', 'clientes')] },
      { titulo: 'Negocio', enlaces: [e('/admin/barberia', 'Mi barbería', 'barberias'), e('/admin/equipo', 'Barberos', 'barberos'), e('/admin/servicios', 'Servicios', 'servicios'), e('/admin/horarios', 'Horarios', 'horarios')] },
      { titulo: 'Dinero', enlaces: [e('/admin/liquidaciones', 'Liquidaciones', 'liquidaciones'), e('/admin/gastos', 'Gastos', 'gastos')] },
    ];
  } else {
    grupos = [{ titulo: 'Principal', enlaces: [e('/barbero', 'Mi agenda', 'agenda')] }];
  }
  grupos.push({ titulo: 'Ajustes', enlaces: [e('/cuenta', 'Mi cuenta', 'cuenta')] });
  return (
    <>
      {limite > 0 && <Inactividad limiteMs={limite} />}
      <AvisosAuto clave={pushListo() ? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY : null} />
      <Marco grupos={grupos} negocio={negocio} usuario={perfil?.nombre ?? 'Usuario'} rol={rol}>{children}</Marco>
    </>
  );
}
