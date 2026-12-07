"use server";

// JOJO-160 · HU17 - Consultar y gestionar mis órdenes.
// HU18 · Estado y fecha.
// HU19 · Calificar servicio.

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

const RUTA = "/cliente/mis-ordenes";

const ERROR_CARGA =
  "No se pudieron cargar tus órdenes. Intenta nuevamente.";

const ERROR_CANCELACION =
  "No se pudo cancelar la orden. Intenta nuevamente.";

const MENSAJE_ERROR =
  "No se pudo completar la operación. Intenta nuevamente.";

// =========================================================
// HU17 · Consultar las órdenes del cliente.
// =========================================================

export async function listarMisOrdenes() {
  await requireRol("cliente");

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ordenes")
      .select(`
        id,
        codigo,
        estado,
        fecha_registro,
        fecha_programada,
        fecha_visita,
        franja,
        horario_preferido,
        direccion_atencion,
        motivo_cancelacion,
        averias (
          codigo,
          descripcion,
          tipos_averia (
            nombre
          )
        ),
        calificaciones (
          puntaje,
          comentario
        )
      `)
      .order("fecha_registro", {
        ascending: false,
      });

    if (error) {
      console.error(
        "[HU17] Error al listar órdenes:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_CARGA,
        reintentar: true,
      };
    }

    // Mantener los datos del frontend existente
    // y agregar el formato solicitado por JOJO-157.
    const ordenes = (data || []).map((orden) => {
      const averia = Array.isArray(orden.averias)
        ? orden.averias[0]
        : orden.averias;

      const tipo = Array.isArray(averia?.tipos_averia)
        ? averia.tipos_averia[0]
        : averia?.tipos_averia;

      return {
        ...orden,
        averia: {
          codigo: averia?.codigo || null,
          tipo: tipo?.nombre || null,
        },
      };
    });

    return {
      ok: true,
      ordenes,
    };

  } catch (error) {
    console.error(
      "[HU17] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };
  }
}

// Averías abiertas del cliente que todavía no tienen orden.
// La política averias_ver limita la consulta a las del propio cliente.
export async function listarAveriasPorProgramar() {
  await requireRol("cliente");

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("averias")
      .select(`
        id,
        codigo,
        estado,
        descripcion,
        fecha_registro,
        tipos_averia ( nombre ),
        ordenes ( id )
      `)
      .in("estado", ["Reportada", "En diagnóstico", "No resuelta"])
      .order("fecha_registro", { ascending: false });

    if (error) {
      console.error("[mis-ordenes] averías", error.code, error.message);
      return { ok: false, error: ERROR_CARGA, averias: [] };
    }

    return {
      ok: true,
      averias: (data || []).filter((av) => !(av.ordenes || []).length),
    };
  } catch (error) {
    console.error("[mis-ordenes] averías", error.message);
    return { ok: false, error: ERROR_CARGA, averias: [] };
  }
}

// =========================================================
// HU17 · Cancelar una orden del cliente.
// =========================================================

export async function cancelarOrdenCliente({
  ordenId,
  motivo,
} = {}) {
  await requireRol("cliente");

  // Validar el motivo.
  if (
    typeof motivo !== "string" ||
    !motivo.trim()
  ) {
    return {
      ok: false,
      error: "Escribe el motivo de la cancelación.",
      errores: {
        motivo: "Escribe el motivo de la cancelación.",
      },
    };
  }

  // Validar el identificador UUID de la orden.
  const uuidValido =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof ordenId !== "string" ||
    !uuidValido.test(ordenId)
  ) {
    return {
      ok: false,
      error: "La orden no existe.",
    };
  }

  try {
    const supabase = await createClient();

    // Ejecutar la función SQL de JOJO-159.
    const { data, error } = await supabase.rpc(
      "cancelar_orden_cliente",
      {
        p_orden_id: ordenId,
        p_motivo: motivo.trim(),
      }
    );

    if (error) {
      console.error(
        "[HU17] Error al cancelar orden:",
        error.code,
        error.message
      );

      revalidatePath(RUTA);

      return {
        ok: false,
        error:
          error.code === "P0001"
            ? error.message
            : ERROR_CANCELACION,
      };
    }

    // Actualizar la información de la página.
    revalidatePath(RUTA);

    return {
      ok: true,
      codigo: data,
      mensaje: `Se canceló la orden ${data}.`,
    };

  } catch (error) {
    console.error(
      "[HU17] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_CANCELACION,
    };
  }
}

// Compatibilidad con el frontend existente.
export async function cancelarMiOrden(datos) {
  return cancelarOrdenCliente(datos);
}

// =========================================================
// HU19 · Calificar servicio.
// Se conserva la implementación existente.
// =========================================================

export async function calificarOrden({
  ordenId,
  puntaje,
  comentario,
}) {
  await requireRol("cliente");

  const p = Number(puntaje);

  if (!p || p < 1 || p > 5) {
    return {
      ok: false,
      errores: {
        puntaje: "Elige de 1 a 5 estrellas",
      },
    };
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from("calificaciones")
    .insert({
      orden_id: ordenId,
      puntaje: p,
      comentario: comentario?.trim() || null,
    });

  if (error) {
    console.error(
      "[mis-ordenes] calificar",
      error.code,
      error.message
    );

    return {
      ok: false,
      error:
        error.code === "23505"
          ? "Ya calificaste esta orden."
          : MENSAJE_ERROR,
    };
  }

  revalidatePath(RUTA);

  return { ok: true };
}
