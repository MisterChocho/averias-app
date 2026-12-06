import { getUsuarioActual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { escaparCSV } from "@/lib/csv";
import { MAXIMO_CONFIRMACIONES } from "@/lib/cargos-garantia";
import { generarExcelOrsted, TIPO_EXCEL } from "@/lib/excel-orsted";

export const runtime = "nodejs";

const SIN_CACHE = { "Cache-Control": "private, no-store" };
const CONCEPTO = "Reparación fuera de garantía";
const COLUMNAS_EXCEL = [
  { header: "Orden", width: 25, formato: "@", destacar: true },
  { header: "Tipo de documento", width: 23, alinear: "center" },
  { header: "DNI / RUC", width: 20, formato: "@" },
  { header: "Concepto", width: 34, ajustar: true },
  { header: "Importe", width: 20, formato: '"S/ "#,##0.00', alinear: "right", destacar: true },
  { header: "Periodo previsto", width: 21, formato: "mm/yyyy", alinear: "right" },
  { header: "Moneda", width: 13, alinear: "center" },
  { header: "ID de cargo", width: 43, formato: "@" },
];

function tipoDocumento(documento) {
  return documento.length === 8 ? "DNI" : "RUC";
}

export async function GET(request) {
  const usuario = await getUsuarioActual();
  if (usuario?.perfil?.rol !== "gerente") {
    return new Response("Acceso restringido a gerencia.", { status: usuario ? 403 : 401, headers: SIN_CACHE });
  }

  const parametros = request ? new URL(request.url).searchParams : null;
  const plantilla = parametros?.get("plantilla") === "1";
  const excel = !plantilla && parametros?.get("formato")?.toLowerCase() === "xlsx";
  const supabase = await createClient();
  const cargos = [];
  let ultimoId = null;
  // Excluye los cargos anulados (supabase/35_reportes_cargo.sql); sin ese script, la columna no existe.
  let sinAnulados = true;

  for (;;) {
    const consulta = supabase.from("cargos_fuera_garantia")
      .select("id,documento,codigo_orden,importe,periodo_previsto")
      .is("aplicado_en", null).not("aprobado_en", "is", null);
    if (sinAnulados) consulta.is("anulado_en", null);
    if (plantilla) consulta.order("periodo_previsto");
    consulta.order("id").limit(MAXIMO_CONFIRMACIONES);
    if (ultimoId) consulta.gt("id", ultimoId);
    const { data, error } = await consulta;
    if (error && sinAnulados && !ultimoId) { sinAnulados = false; continue; }
    if (error) return new Response("No se pudo exportar el lote de facturación.", { status: 500, headers: SIN_CACHE });

    cargos.push(...data);
    if (plantilla || data.length < MAXIMO_CONFIRMACIONES) break;
    ultimoId = data.at(-1).id;
  }

  if (excel) {
    const filas = cargos.map((cargo) => [
      cargo.codigo_orden, tipoDocumento(cargo.documento), cargo.documento, CONCEPTO,
      Number(cargo.importe), new Date(`${cargo.periodo_previsto}T00:00:00Z`), "PEN", cargo.id,
    ]);
    try {
      const archivo = await generarExcelOrsted({
        nombreHoja: "Cargos aprobados",
        titulo: "Cargos aprobados",
        descripcion: "Cargos pendientes de incorporar a facturación",
        columnas: COLUMNAS_EXCEL,
        filas,
      });
      return new Response(archivo, { headers: {
        ...SIN_CACHE,
        "Content-Type": TIPO_EXCEL,
        "Content-Disposition": 'attachment; filename="cargos-aprobados.xlsx"',
      } });
    } catch (error) {
      console.error("[cargos/exportar]", error.message);
      return new Response("No se pudo generar el Excel de cargos aprobados.", { status: 500, headers: SIN_CACHE });
    }
  }

  const cabecera = "cargo_id,tipo_documento,documento,orden,concepto,moneda,importe,periodo_previsto";
  const filas = [plantilla ? `${cabecera},numero_recibo,periodo_recibo` : cabecera];
  for (const cargo of cargos) {
    const fila = [
      cargo.id, tipoDocumento(cargo.documento), cargo.documento, cargo.codigo_orden,
      CONCEPTO, "PEN", Number(cargo.importe).toFixed(2), cargo.periodo_previsto.slice(0, 7),
    ].map(escaparCSV).join(",");
    filas.push(plantilla ? `${fila},,` : fila);
  }

  return new Response("\uFEFF" + filas.join("\r\n"), {
    headers: {
      ...SIN_CACHE,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${plantilla ? "plantilla-recibos" : "cargos-pendientes-facturacion"}.csv"`,
    },
  });
}
