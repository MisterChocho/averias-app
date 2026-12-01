export function escaparCSV(valor) {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "number") return String(valor);

  let texto = String(valor);
  // Evita que las hojas de cálculo interpreten los datos como fórmulas.
  if (/^[\s]*[=+\-@]/.test(texto)) texto = "'" + texto;
  return `"${texto.replace(/"/g, '""')}"`;
}
