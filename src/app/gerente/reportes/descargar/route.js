
/*
 * JOJO-202 · HU23
 * Exportar datos del embudo en Excel y CSV.
 */

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUsuarioActual } from "@/lib/auth";
import { escaparCSV } from "@/lib/csv";
import { generarExcelOrsted, TIPO_EXCEL } from "@/lib/excel-orsted";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ESTADOS = {
  Pendiente: { fondo: "FFFFF0D4", tinta: "FF804608" },
  Asignada: { fondo: "FFEAF7F9", tinta: "FF07596B" },
  "En atención": { fondo: "FFEEEAFE", tinta: "FF512899" },
  Cerrada: { fondo: "FFE4F5EB", tinta: "FF126441" },
  Cancelada: { fondo: "FFF0F2F5", tinta: "FF3D4D5B" },
};
const FORMATO_HORAS = { formato: "#,##0.0", alinear: "right" };

const COLUMNAS = [
  { header: "Código de orden", key: "orden_codigo", width: 26, formato: "@", destacar: true },
  { header: "Cliente", key: "cliente", width: 32, ajustar: true },
  { header: "Tipo de avería", key: "tipo", width: 27, ajustar: true },
  { header: "Zona", key: "zona", width: 23, ajustar: true },
  { header: "Técnico", key: "tecnico", width: 31, ajustar: true },
  { header: "Horas hasta la orden", key: "horas_antes_orden", width: 24, ...FORMATO_HORAS },
  { header: "Horas en Pendiente", key: "horas_pendiente", width: 24, ...FORMATO_HORAS },
  { header: "Horas en Asignada", key: "horas_asignada", width: 24, ...FORMATO_HORAS },
  { header: "Horas en Atención", key: "horas_atencion", width: 24, ...FORMATO_HORAS },
  { header: "Horas totales", key: "horas_total", width: 19, ...FORMATO_HORAS, destacar: true },
  { header: "Estado", key: "estado", width: 20, alinear: "center", estados: ESTADOS },
  { header: "Calificación", key: "calificacion", width: 17, formato: "0", alinear: "right" },
];

const ERROR_GENERACION =
  "No se pudo generar el reporte. Intenta nuevamente.";

// Generar respuestas de error.
function responderError(
  mensaje,
  status = 400,
  reintentar = false
) {
  return NextResponse.json(
    {
      ok: false,
      error: mensaje,
      reintentar,
    },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

// Validar fechas con formato YYYY-MM-DD.
function fechaValida(fecha) {
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }

  const valor = new Date(`${fecha}T00:00:00Z`);

  return (
    !Number.isNaN(valor.getTime()) &&
    valor.toISOString().slice(0, 10) === fecha
  );
}

// Generar archivo CSV.
function generarCSV(datos) {
  const encabezado = COLUMNAS
    .map((columna) => escaparCSV(columna.header))
    .join(",");

  const filas = datos.map((fila) =>
    COLUMNAS
      .map((columna) => escaparCSV(fila[columna.key]))
      .join(",")
  );

  // BOM UTF-8 para conservar tildes y ñ en Excel.
  return "\uFEFF" + [encabezado, ...filas].join("\r\n");
}

function generarExcel(datos, desde, hasta) {
  const fecha = (valor) => valor.split("-").reverse().join("/");
  return generarExcelOrsted({
    nombreHoja: "Averías",
    titulo: "Reporte de averías",
    descripcion: `Del ${fecha(desde)} al ${fecha(hasta)}`,
    columnas: COLUMNAS,
    filas: datos.map((fila) => COLUMNAS.map(({ key }) => fila[key])),
  });
}

// Consultar todos los registros por bloques.
// Evita el límite de filas de Supabase.
async function consultarReporte(
  supabase,
  desde,
  hasta
) {
  const filas = [];
  const TAMANO_PAGINA = 500;

  let inicio = 0;

  while (true) {
    const { data, error } = await supabase
      .rpc("exportar_averias", {
        p_desde: desde,
        p_hasta: hasta,
      })
      .range(
        inicio,
        inicio + TAMANO_PAGINA - 1
      );

    if (error) {
      throw error;
    }

    if (!data || data.length === 0) {
      break;
    }

    filas.push(...data);
    inicio += data.length;
  }

  return filas;
}

// Ruta GET para descargar el reporte.
export async function GET(request) {
  try {
    // Validar sesión.
    const usuario = await getUsuarioActual();

    if (!usuario) {
      return responderError(
        "Debes iniciar sesión.",
        401
      );
    }

    // Validar rol.
    if (usuario.perfil?.rol !== "gerente") {
      return responderError(
        "Solo el gerente puede exportar el reporte.",
        403
      );
    }

    // Obtener parámetros de la URL.
    const { searchParams } = new URL(request.url);

    const desde = searchParams.get("desde");
    const hasta = searchParams.get("hasta");
    const formatoSolicitado = searchParams.get("formato")?.toLowerCase();
    const formato = formatoSolicitado === "excel" ? "xlsx" : formatoSolicitado;

    // Validar fechas obligatorias.
    if (!desde || !hasta) {
      return responderError(
        "Elige las dos fechas del rango."
      );
    }

    // Validar formato de fechas.
    if (!fechaValida(desde) || !fechaValida(hasta)) {
      return responderError(
        "Elige fechas válidas."
      );
    }

    // Validar orden cronológico.
    if (desde > hasta) {
      return responderError(
        "La fecha inicial no puede ser posterior a la final."
      );
    }

    // Validar formato del archivo.
    if (!["csv", "xlsx"].includes(formato)) {
      return responderError(
        "Elige Excel o CSV."
      );
    }

    const supabase = await createClient();

    // Ejecutar la función SQL de JOJO-201.
    const datos = await consultarReporte(
      supabase,
      desde,
      hasta
    );

    // Evitar descargar reportes vacíos.
    if (datos.length === 0) {
      return responderError(
        "No hay averías en ese rango.",
        404
      );
    }

    const nombre =
      `reporte-averias-${desde}_${hasta}.${formato}`;

    // Descargar CSV.
    if (formato === "csv") {
      const contenido = generarCSV(datos);

      return new NextResponse(contenido, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            `attachment; filename="${nombre}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    // Descargar Excel.
    const archivo = await generarExcel(datos, desde, hasta);

    return new NextResponse(
      archivo,
      {
        status: 200,
        headers: {
          "Content-Type": TIPO_EXCEL,
          "Content-Disposition":
            `attachment; filename="${nombre}"`,
          "Cache-Control": "private, no-store",
        },
      }
    );

  } catch (error) {
    console.error(
      "[HU23] Error al exportar:",
      error.code,
      error.message
    );

    if (error.code === "P0001") {
      return responderError(
        error.message,
        400
      );
    }

    return responderError(
      ERROR_GENERACION,
      500,
      true
    );
  }
}
