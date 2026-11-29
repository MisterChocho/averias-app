
"use server";

// JOJO-167 · HU18 - Consultar fecha de atención.

import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

const ERROR_CARGA =
  "No se pudo cargar tu cita. Intenta nuevamente.";

const UUID_VALIDO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Convertir el horario existente al formato de HU18.
function normalizarFranja(horario) {
  if (!horario) return null;

  const valor = horario.trim().toLowerCase();

  if (valor === "mañana" || valor === "mañanas") {
    return "Mañana";
  }

  if (valor === "tarde" || valor === "tardes") {
    return "Tarde";
  }

  return null;
}

// Consultar la cita de una orden del cliente.
export async function cargarCita(ordenId) {
  // Validar sesión y rol.
  await requireRol("cliente");

  // Validar el identificador de la orden.
  if (
    typeof ordenId !== "string" ||
    !UUID_VALIDO.test(ordenId)
  ) {
    return {
      ok: false,
      error: "La orden no existe.",
    };
  }

  try {
    const supabase = await createClient();

    // Consultar únicamente los datos de la cita.
    // RLS restringe el acceso a las órdenes propias.
    const { data, error } = await supabase
      .from("ordenes")
      .select(`
        id,
        codigo,
        estado,
        fecha_programada,
        horario_preferido
      `)
      .eq("id", ordenId)
      .maybeSingle();

    // Controlar errores de Supabase.
    if (error) {
      console.error(
        "[HU18] Error al cargar cita:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_CARGA,
        reintentar: true,
      };
    }

    // La orden no existe o pertenece a otro cliente.
    if (!data) {
      return {
        ok: false,
        error: "La orden no existe.",
      };
    }

    // Adaptar los nombres de la base de datos
    // al contrato establecido en JOJO-164.
    const fechaVisita = data.fecha_programada ?? null;

    return {
      ok: true,
      orden: {
        id: data.id,
        codigo: data.codigo,
        estado: data.estado,
        fecha_visita: fechaVisita,
        franja: fechaVisita
          ? normalizarFranja(data.horario_preferido)
          : null,
      },
    };

  } catch (error) {
    console.error(
      "[HU18] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };
  }
}
