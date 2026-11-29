"use server";

// =========================================================
// HU20 · Visualizar embudo de atencion.
// JOJO-230 · HU28 - Identificar ordenes vencidas.
// =========================================================

import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const ETAPAS = [
  "Reportada",
  "En diagnóstico",
  "Pendiente",
  "Asignada",
  "En atención",
  "Cerrada/Resuelta",
];

const ERROR_EMBUDO =
  "No se pudo cargar el embudo. Intenta nuevamente.";

const ERROR_FILTROS =
  "No se pudieron cargar los filtros. Intenta nuevamente.";

const ERROR_UMBRAL =
  "No se pudo guardar el umbral. Intenta nuevamente.";

const UMBRAL_INVALIDO =
  "El umbral debe ser un número de horas mayor que cero.";

// =========================================================
// Funciones auxiliares.
// =========================================================

function vacio(valor) {
  return (
    valor === undefined ||
    valor === null ||
    String(valor).trim() === ""
  );
}

// Validar fechas YYYY-MM-DD.

function fechaIso(valor) {
  if (vacio(valor)) return null;

  const texto = String(valor).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return undefined;
  }

  const fecha = new Date(
    `${texto}T00:00:00Z`
  );

  if (
    Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== texto
  ) {
    return undefined;
  }

  return texto;
}

// Validar identificadores de filtros.

function idFiltro(valor) {
  if (vacio(valor)) return null;

  const id = Number(valor);

  return (
    Number.isInteger(id) &&
    id > 0 &&
    id <= 2147483647
  )
    ? id
    : undefined;
}

// Validar el umbral de horas.

function validarHoras(valor) {
  if (
    typeof valor !== "number" &&
    typeof valor !== "string"
  ) {
    return null;
  }

  if (vacio(valor)) return null;

  const horas = Number(valor);

  if (
    !Number.isSafeInteger(horas) ||
    horas <= 0
  ) {
    return null;
  }

  return horas;
}

// =========================================================
// HU20 · Cargar filtros del embudo.
// =========================================================

export async function cargarFiltrosEmbudo() {
  await requireRol("gerente");

  try {

    const supabase = await createClient();

    const [zonasRes, tiposRes] =
      await Promise.all([

        supabase
          .from("zonas")
          .select("id, nombre")
          .order("nombre", {
            ascending: true,
          }),

        supabase
          .from("tipos_averia")
          .select("id, nombre")
          .order("nombre", {
            ascending: true,
          }),

      ]);

    if (zonasRes.error || tiposRes.error) {

      const error =
        zonasRes.error || tiposRes.error;

      console.error(
        "[embudo] filtros",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_FILTROS,
        reintentar: true,
      };

    }

    return {
      ok: true,
      zonas: zonasRes.data || [],
      tipos: tiposRes.data || [],
    };

  } catch (error) {

    console.error(
      "[embudo] filtros",
      error.message
    );

    return {
      ok: false,
      error: ERROR_FILTROS,
      reintentar: true,
    };

  }
}

// =========================================================
// HU20 y HU28 · Consultar el embudo.
// =========================================================

export async function cargarEmbudo({
  desde,
  hasta,
  zonaId,
  tipoId,
  soloVencidas = false,
} = {}) {

  await requireRol("gerente");

  // Validar los filtros existentes.

  const fDesde = fechaIso(desde);
  const fHasta = fechaIso(hasta);

  const zona = idFiltro(zonaId);
  const tipo = idFiltro(tipoId);

  if (
    fDesde === undefined ||
    fHasta === undefined
  ) {
    return {
      ok: false,
      error: "La fecha indicada no es válida.",
    };
  }

  if (zona === undefined) {
    return {
      ok: false,
      error: "La zona indicada no es válida.",
    };
  }

  if (tipo === undefined) {
    return {
      ok: false,
      error: "El tipo de avería indicado no es válido.",
    };
  }

  if (
    fDesde &&
    fHasta &&
    fDesde > fHasta
  ) {
    return {
      ok: false,
      error:
        "La fecha inicial no puede ser posterior a la final.",
    };
  }

  // Validar el filtro Solo vencidas.

  if (typeof soloVencidas !== "boolean") {
    return {
      ok: false,
      error: "El filtro de vencidas no es válido.",
    };
  }

  try {

    const supabase = await createClient();

    // Consultar la funcion ampliada de HU28.

    const { data, error } = await supabase.rpc(
      "embudo_atencion_hu28",
      {
        p_desde: fDesde,
        p_hasta: fHasta,
        p_zona_id: zona,
        p_tipo_id: tipo,
        p_solo_vencidas: soloVencidas,
      }
    );

    if (error) {

      console.error(
        "[HU28] cargar embudo",
        error.code,
        error.message
      );

      return error.code === "P0001"

        ? {
            ok: false,
            error: error.message,
          }

        : {
            ok: false,
            error: ERROR_EMBUDO,
            reintentar: true,
          };

    }

    // Obtener el umbral y las filas.

    const umbral = data?.umbral == null
      ? null
      : Number(data.umbral);

    const filas = data?.filas || [];

    // Conservar el formato de HU20
    // e incorporar los nuevos campos.

    const ordenes = filas
      .map((fila) => ({

        id: fila.averia_id,
        etapa: fila.etapa,
        averia: fila.averia_codigo,
        orden: fila.orden_codigo,
        cliente: fila.cliente,
        tipo: fila.tipo,
        zona: fila.zona,
        tecnico: fila.tecnico,
        fecha_registro: fila.fecha_registro,

        // Nuevos datos de HU28.

        vencida: fila.vencida === true,

        horas_abierta:
          fila.horas_abierta == null
            ? null
            : Number(fila.horas_abierta),

      }))

      .sort((a, b) => {

        const diferencia =
          new Date(a.fecha_registro) -
          new Date(b.fecha_registro);

        return diferencia !== 0

          ? diferencia

          : String(a.averia || "").localeCompare(
              String(b.averia || "")
            );

      });

    // Calcular los totales por etapa.

    const etapas = ETAPAS.map((nombre) => {

      const registros = ordenes.filter(
        (orden) => orden.etapa === nombre
      );

      return {
        nombre,
        total: registros.length,

        // Contar las vencidas de cada etapa.

        vencidas: registros.filter(
          (orden) => orden.vencida
        ).length,
      };

    });

    // Calcular el resumen general.

    const totalVencidas = ordenes.filter(
      (orden) => orden.vencida
    ).length;

    return {
      ok: true,
      etapas,
      ordenes,

      // Nuevos campos de HU28.

      umbral,
      soloVencidas,
      totalVencidas,

      aviso: umbral === null

        ? "Define el umbral para ver las órdenes vencidas."

        : null,
    };

  } catch (error) {

    console.error(
      "[HU28] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_EMBUDO,
      reintentar: true,
    };

  }
}

// =========================================================
// HU28 · Guardar el umbral de vencimiento.
// =========================================================

export async function guardarUmbral({
  horas,
} = {}) {

  await requireRol("gerente");

  // Validar el numero de horas.

  const valor = validarHoras(horas);

  if (valor === null) {
    return {
      ok: false,
      error: UMBRAL_INVALIDO,
      errores: {
        horas: UMBRAL_INVALIDO,
      },
    };
  }

  try {

    const supabase = await createClient();

    // Guardar mediante la funcion SQL de JOJO-229.

    const { error } = await supabase.rpc(
      "guardar_umbral_hu28",
      {
        p_horas: valor,
      }
    );

    if (error) {

      console.error(
        "[HU28] guardar umbral",
        error.code,
        error.message
      );

      return {
        ok: false,

        error: error.code === "P0001"

          ? error.message

          : ERROR_UMBRAL,

        reintentar: error.code !== "P0001",
      };

    }

    // Actualizar la pantalla del embudo.

    revalidatePath("/gerente/embudo");

    return {
      ok: true,
      umbral: valor,
      mensaje:
        `Umbral actualizado correctamente a ${valor} horas.`,
    };

  } catch (error) {

    console.error(
      "[HU28] guardar umbral",
      error.message
    );

    return {
      ok: false,
      error: ERROR_UMBRAL,
      reintentar: true,
    };

  }
}
