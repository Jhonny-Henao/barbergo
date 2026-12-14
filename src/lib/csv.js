// Separador ';' y BOM para que Excel en español lo abra bien.
const celda = (v) => {
  let t = String(v ?? '');
  // Un nombre como "=HIPERVINCULO(...)" no debe ejecutarse como fórmula en Excel.
  if (/^\s*[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replaceAll('"', '""')}"`;
};
export const aCSV = (filas) => '\uFEFF' + filas.map((f) => f.map(celda).join(';')).join('\r\n');
