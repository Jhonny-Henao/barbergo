/**
 * Supabase entrega máximo 1000 filas por consulta y no avisa si faltaron. Esto pide por tandas hasta traerlas todas.
 * construir(desde, hasta) debe devolver la consulta ya con orden estable (ej: .order('inicio').order('id')) y .range(desde, hasta).
 */
export async function todasLasFilas(construir, tanda = 1000) {
  const filas = [];
  for (let desde = 0; ; desde += tanda) {
    const { data, error } = await construir(desde, desde + tanda - 1);
    if (error) throw new Error('No se pudo cargar la información');
    filas.push(...data);
    if (data.length < tanda) return filas;
  }
}
