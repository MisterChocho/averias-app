import { leerFilasCSV } from "./csv";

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

export const MAXIMO_CONFIRMACIONES = 500;
export const MAXIMO_ARCHIVO_RECIBOS = 256 * 1024;

const ID_CARGO = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const CODIGO_ORDEN = /^OR-\d{1,20}$/i;
const NUMERO_RECIBO = /^[a-zA-Z0-9][a-zA-Z0-9 ./_-]{0,59}$/;
const PERIODO_RECIBO = /^20\d{2}-(0[1-9]|1[0-2])$/;

export function idCargoValido(valor) {
  return typeof valor === "string" && ID_CARGO.test(valor);
}

export function datosRecibo(numero, periodo) {
  const numero_recibo = typeof numero === "string" ? numero.trim() : "";
  const periodo_recibo = typeof periodo === "string" ? periodo.trim() : "";
  if (!NUMERO_RECIBO.test(numero_recibo) || !PERIODO_RECIBO.test(periodo_recibo)) return null;
  return { numero_recibo, periodo_recibo };
}

export function leerConfirmaciones(texto) {
  if (typeof texto !== "string" || texto.length > MAXIMO_ARCHIVO_RECIBOS) {
    return { error: "Selecciona un archivo CSV de hasta 256 KB." };
  }
  // Quita el BOM de Excel y las líneas vacías iniciales sin quitar las celdas finales vacías.
  const filas = leerFilasCSV(texto.replace(/^\uFEFF?(?:[ \t]*\r?\n)*/, ""));
  if (!filas?.length) return { error: "Revisa el formato del lote. El CSV está vacío o tiene comillas sin cerrar." };

  const sinCabecera = idCargoValido(filas[0][0]);
  const cabecera = sinCabecera ? ["cargo_id", "numero_recibo", "periodo_recibo"] : filas[0].map((campo) => campo.toLowerCase());
  const id = cabecera.indexOf("cargo_id");
  const orden = cabecera.findIndex((campo) => campo === "orden" || campo === "codigo_orden");
  const recibo = cabecera.indexOf("numero_recibo");
  const periodo = cabecera.indexOf("periodo_recibo");
  if (recibo < 0 && periodo < 0 && id >= 0 && cabecera.includes("periodo_previsto")) {
    return { error: "Este archivo contiene cargos pendientes. Registra el recibo desde la tabla o usa la plantilla para confirmar un lote." };
  }
  if ((id < 0 && orden < 0) || recibo < 0 || periodo < 0) {
    return { error: "Revisa el formato del lote. El CSV debe incluir cargo_id u orden, numero_recibo y periodo_recibo." };
  }

  const confirmaciones = [];
  let sinRecibo = 0;
  for (let i = sinCabecera ? 0 : 1; i < filas.length; i++) {
    const fila = filas[i];
    if (!fila.some(Boolean)) continue;
    const cargoId = fila[id] ?? "";
    const codigoOrden = fila[orden] ?? "";
    const numeroRecibo = fila[recibo] ?? "";
    const periodoRecibo = fila[periodo] ?? "";
    const numero = i + 1;

    if (fila.length !== cabecera.length
      || (!cargoId && !codigoOrden)
      || (cargoId && !idCargoValido(cargoId))
      || (codigoOrden && !CODIGO_ORDEN.test(codigoOrden))) {
      return { error: `Revisa el formato del lote. Verifica el ID de cargo o el código de orden en la fila ${numero}.` };
    }
    if (!sinCabecera && !numeroRecibo && !periodoRecibo) {
      sinRecibo++;
      continue;
    }
    const reciboValido = datosRecibo(numeroRecibo, periodoRecibo);
    if (!reciboValido) {
      return { error: `Revisa el formato del lote. Verifica el número de recibo y el periodo AAAA-MM en la fila ${numero}.` };
    }
    confirmaciones.push({
      fila: numero,
      cargo_id: cargoId.toLowerCase(),
      orden: codigoOrden.toUpperCase(),
      ...reciboValido,
    });
    if (confirmaciones.length > MAXIMO_CONFIRMACIONES) return { error: `El archivo permite hasta ${MAXIMO_CONFIRMACIONES} confirmaciones por lote.` };
  }

  if (!confirmaciones.length) return { error: "El archivo todavía no contiene recibos confirmados." };
  return { confirmaciones, sinRecibo };
}
