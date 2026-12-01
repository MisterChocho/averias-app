export function escaparCSV(valor) {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "number") return String(valor);

  let texto = String(valor);
  // Evita que las hojas de cálculo interpreten los datos como fórmulas.
  if (/^[\s]*[=+\-@]/.test(texto)) texto = "'" + texto;
  return `"${texto.replace(/"/g, '""')}"`;
}

export function leerFilasCSV(texto) {
  const cabecera = texto.split(/\r?\n/, 1)[0];
  const separador = ["\t", ";", ","].find((signo) => cabecera.includes(signo)) ?? ",";
  const celda = new RegExp(`(?:[ ]*"((?:[^"]|"")*)"[ ]*|([^"${separador}\\r\\n]*))(${separador}|\\r?\\n|$)`, "y");
  const filas = [];
  let fila = [];

  while (celda.lastIndex < texto.length) {
    const partes = celda.exec(texto);
    if (!partes) return null;
    const [, entreComillas, literal, fin] = partes;
    fila.push((entreComillas?.replaceAll('""', '"') ?? literal).trim());
    if (fin !== separador) {
      filas.push(fila);
      fila = [];
    }
  }

  if (fila.length) filas.push([...fila, ""]);
  return filas;
}
