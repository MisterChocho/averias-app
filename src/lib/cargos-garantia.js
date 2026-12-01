export function importeValido(valor) {
  if (typeof valor !== "number" && typeof valor !== "string") return null;
  const texto = String(valor).trim().replace(",", ".");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(texto) || Number(texto) <= 0) return null;
  return Number(texto).toFixed(2);
}

export function mostrarImporte(importe) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(Number(importe));
}

export function mostrarFechaCargo(fecha) {
  return new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" }).format(new Date(fecha));
}

export function mostrarPeriodo(periodo) {
  return new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${periodo}T00:00:00Z`));
}

export function leerConfirmaciones(texto) {
  if (typeof texto !== "string" || texto.length > 65_000) return null;
  const lineas = texto.trim().split(/\r?\n/).filter((linea) => linea.trim());
  const primera = lineas[0] ?? "";
  const separador = ["\t", ";", ","].find((signo) => primera.includes(signo)) ?? ",";
  const columnas = (linea) => linea.split(separador).map((campo) => campo.trim().replace(/^"([^"]*)"$/, "$1"));
  if (lineas.length && columnas(lineas[0]).join(",") === "cargo_id,numero_recibo,periodo_recibo") lineas.shift();
  if (lineas.length === 0 || lineas.length > 500) return null;

  const confirmaciones = [];
  for (const linea of lineas) {
    const celdas = columnas(linea);
    const [cargo_id, numero_recibo, periodo_recibo] = celdas;
    if (celdas.length !== 3 || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(cargo_id)
      || !/^[a-zA-Z0-9][a-zA-Z0-9 ./_-]{0,59}$/.test(numero_recibo)
      || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(periodo_recibo)) return null;
    confirmaciones.push({ cargo_id: cargo_id.toLowerCase(), numero_recibo, periodo_recibo });
  }
  return confirmaciones;
}
