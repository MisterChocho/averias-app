"use server";

// JOJO-167 · HU18.
// Actualización de compatibilidad con HU25.

import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

const ERROR_CARGA =
  "No se pudo cargar tu cita. Intenta nuevamente.";

const UUID_VALIDO =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function cargarCita(ordenId) {
  await requireRol("cliente");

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

    const { data, error } = await supabase
      .from("ordenes")
      .select(`
        id,
        codigo,
        estado,
        fecha_visita,
        franja
      `)
      .eq("id", ordenId)
      .maybeSingle();

    if (error) {
      console.error(
        "[HU18] cargar cita",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_CARGA,
        reintentar: true,
      };
    }

    if (!data) {
      return {
        ok: false,
        error: "La orden no existe.",
      };
    }

    return {
      ok: true,
      orden: {
        id: data.id,
        codigo: data.codigo,
        estado: data.estado,
        fecha_visita: data.fecha_visita ?? null,
        franja: data.franja ?? null,
      },
    };

  } catch (error) {
    console.error("[HU18]", error.message);

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };
  }
}
