import { diaCorto } from './tiempo.js';

/**
 * Qué recordatorio corresponde según los días que faltan.
 * 3 = "faltan pocos días" (se envía una sola vez cuando faltan 3, 2 o 1 días, así un día sin ejecutar no lo pierde).
 * 0 = "vence hoy". Cualquier otro caso: nada.
 */
export function tipoRecordatorio(dias) {
  if (dias === 0) return 0;
  if (dias >= 1 && dias <= 3) return 3;
  return null;
}

const cuando = (dias) => (dias === 0 ? 'vence hoy' : dias === 1 ? 'vence mañana' : `vence en ${dias} días`);

/** Texto corto para el aviso al celular del admin. */
export function avisoVencimiento(dias, vence) {
  return {
    titulo: dias === 0 ? 'Tu suscripción vence hoy' : 'Tu suscripción vence pronto',
    cuerpo: `Tu suscripción de BarberGo ${cuando(dias)} (${diaCorto(vence)}). Renueva para no perder el acceso.`,
    url: '/admin',
  };
}

/** Mensaje para enviar por WhatsApp al dueño de la barbería. datosPago es opcional (ej: "Nequi 300 123 4567"). */
export function mensajeCobro(nombre, dias, vence, datosPago) {
  const estado = dias < 0 ? `venció hace ${-dias} ${dias === -1 ? 'día' : 'días'}` : cuando(dias);
  const base = `Hola, te escribimos de BarberGo. La suscripción de ${nombre} ${estado} (${vence}).`;
  return datosPago ? `${base} Para renovar puedes pagar por: ${datosPago}. Cuando pagues, avísanos por aquí.` : `${base} Para renovar, responde este mensaje y te damos los datos de pago.`;
}

/** Enlace de WhatsApp con el mensaje ya escrito. telefono en formato +57XXXXXXXXXX. */
export const enlaceWhatsApp = (telefono, texto) => `https://wa.me/${String(telefono).replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;

/** Frase para el banner del admin de la barbería. dias puede ser negativo (ya venció). */
export function textoSuscripcion(estado, dias, vence, diasGracia = 3) {
  if (dias === null || dias === undefined) return 'Tu barbería no tiene suscripción activa.';
  if (estado === 'por_vencer') return dias === 0 ? `Tu suscripción vence hoy (${vence}).` : `Tu suscripción vence ${dias === 1 ? 'mañana' : `en ${dias} días`} (${vence}).`;
  if (estado === 'en_gracia') {
    const restan = Math.max(0, diasGracia + dias);
    return `Tu suscripción venció el ${vence}. Tienes ${restan} día${restan === 1 ? '' : 's'} de gracia antes de que el panel quede solo en lectura.`;
  }
  return `Tu suscripción venció el ${vence} y el panel está en solo lectura.`;
}
