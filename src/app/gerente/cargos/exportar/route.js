import { getUsuarioActual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { escaparCSV } from "@/lib/csv";
import { MAXIMO_CONFIRMACIONES } from "@/lib/cargos-garantia";

const SIN_CACHE = { "Cache-Control": "private, no-store" };

export async function GET(request) {
  const usuario = await getUsuarioActual();
  if (usuario?.perfil?.rol !== "gerente") {
    return new Response("Acceso restringido a gerencia.", { status: usuario ? 403 : 401, headers: SIN_CACHE });
  }

  const plantilla = request && new URL(request.url).searchParams.get("plantilla") === "1";
  const supabase = await createClient();
  const cabecera = "cargo_id,tipo_documento,documento,orden,concepto,moneda,importe,periodo_previsto";
  const filas = [plantilla ? `${cabecera},numero_recibo,periodo_recibo` : cabecera];
  let ultimoId = null;

  for (;;) {
    const consulta = supabase.from("cargos_fuera_garantia")
      .select("id,documento,codigo_orden,importe,periodo_previsto")
      .is("aplicado_en", null).not("aprobado_en", "is", null);
    if (plantilla) consulta.order("periodo_previsto");
    consulta.order("id").limit(MAXIMO_CONFIRMACIONES);
    if (ultimoId) consulta.gt("id", ultimoId);
    const { data, error } = await consulta;
    if (error) return new Response("No se pudo exportar el lote de facturación.", { status: 500, headers: SIN_CACHE });

    for (const cargo of data) {
      const fila = [
        cargo.id, cargo.documento.length === 8 ? "DNI" : "RUC", cargo.documento, cargo.codigo_orden,
        "Reparación fuera de garantía", "PEN", Number(cargo.importe).toFixed(2), cargo.periodo_previsto.slice(0, 7),
      ].map(escaparCSV).join(",");
      filas.push(plantilla ? `${fila},,` : fila);
    }
    if (plantilla || data.length < MAXIMO_CONFIRMACIONES) break;
    ultimoId = data.at(-1).id;
  }

  return new Response("\uFEFF" + filas.join("\r\n"), {
    headers: {
      ...SIN_CACHE,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${plantilla ? "plantilla-recibos" : "cargos-pendientes-facturacion"}.csv"`,
    },
  });
}
