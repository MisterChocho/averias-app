
"use server";

// JOJO-174 · HU19 - Calificar el servicio recibido.

import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const RUTA = "/cliente/calificaciones";

const ERROR_CARGA =
  "No se pudieron cargar tus órdenes. Intenta nuevamente.";

const ERROR_REGISTRO =
  "No se pudo guardar tu calificación. Intenta nuevamente.";

const UUID_VALIDO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// =========================================================
// Consultar órdenes pendientes y calificadas.
// =========================================================

export async function listarCalificaciones() {
  await requireRol("cliente");

  try {
    const supabase = await createClient();

    // Consultar las órdenes cerradas del cliente.
    const { data, error } = await supabase
      .from("ordenes")
      .select(`
        id,
        codigo,
        estado,
        fecha_cierre,
        averias (
          codigo,
          tipos_averia (
            nombre
          )
        ),
        calificaciones (
          puntaje,
          comentario,
          fecha
        )
      `)
      .eq("estado", "Cerrada")
      .order("fecha_cierre", {
        ascending: false,
        nullsFirst: false,
      });

    if (error) {
      console.error(
        "[HU19] Error al listar calificaciones:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_CARGA,
        reintentar: true,
      };
    }

    const pendientes = [];
    const calificadas = [];

    // Separar las órdenes según su calificación.
    for (const orden of data || []) {

      const averia = Array.isArray(orden.averias)
        ? orden.averias[0]
        : orden.averias;

      const tipo = Array.isArray(averia?.tipos_averia)
        ? averia.tipos_averia[0]
        : averia?.tipos_averia;

      const calificacion = Array.isArray(
        orden.calificaciones
      )
        ? orden.calificaciones[0]
        : orden.calificaciones;

      const datosOrden = {
        id: orden.id,
        codigo: orden.codigo,
        estado: orden.estado,
        fecha_cierre: orden.fecha_cierre,
        averia: {
          codigo: averia?.codigo ?? null,
          tipo: tipo?.nombre ?? null,
        },
      };

      if (calificacion) {
        // Orden que ya fue calificada.
        calificadas.push({
          ...datosOrden,
          puntaje: calificacion.puntaje,
          comentario: calificacion.comentario,
          fecha: calificacion.fecha,
        });

      } else {
        // Orden pendiente de calificación.
        pendientes.push(datosOrden);
      }
    }

    return {
      ok: true,
      pendientes,
      calificadas,
    };

  } catch (error) {
    console.error(
      "[HU19] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };
  }
}

// =========================================================
// Registrar la calificación de una orden.
// =========================================================

export async function calificarServicio({
  ordenId,
  puntaje,
  comentario,
} = {}) {

  // Validar sesión y rol.
  await requireRol("cliente");

  // Validar identificador de la orden.
  if (
    typeof ordenId !== "string" ||
    !UUID_VALIDO.test(ordenId)
  ) {
    return {
      ok: false,
      error: "La orden no existe.",
    };
  }

  // Convertir y validar el puntaje.
  const valor = Number(puntaje);

  const errores = {};

  if (
    !["number", "string"].includes(typeof puntaje) ||
    !Number.isInteger(valor) ||
    valor < 1 ||
    valor > 5
  ) {
    errores.puntaje =
      "Elige un puntaje del 1 al 5.";
  }

  // Validar el comentario.
  if (
    comentario != null &&
    typeof comentario !== "string"
  ) {
    return {
      ok: false,
      error: "El comentario no es válido.",
    };
  }

  const texto = comentario?.trim() || "";

  if ([...texto].length > 500) {
    errores.comentario =
      "El comentario no puede pasar de 500 caracteres.";
  }

  // Devolver errores de validación.
  if (Object.keys(errores).length > 0) {
    return {
      ok: false,
      error: errores.puntaje || errores.comentario,
      errores,
    };
  }

  try {
    const supabase = await createClient();

    // Ejecutar función SQL de JOJO-173.
    const { error } = await supabase.rpc(
      "calificar_servicio",
      {
        p_orden_id: ordenId,
        p_puntaje: valor,
        p_comentario: texto || null,
      }
    );

    if (error) {
      console.error(
        "[HU19] Error al guardar calificación:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error:
          error.code === "P0001"
            ? error.message
            : error.code === "23505"
              ? "Ya calificaste este servicio."
              : ERROR_REGISTRO,
      };
    }

    // Actualizar las pantallas relacionadas.
    revalidatePath(RUTA);
    revalidatePath("/cliente/mis-ordenes");
    revalidatePath("/gerente/reportes");

    return {
      ok: true,
      mensaje: "Gracias por calificar.",
    };

  } catch (error) {
    console.error(
      "[HU19] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_REGISTRO,
    };
  }
}
