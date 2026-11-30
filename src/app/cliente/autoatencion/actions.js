
"use server";

// JOJO-146 · HU15 - Guías de autoatención.

import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

const ERROR_CARGA =
  "No se pudieron cargar las guías. Intenta nuevamente.";

export async function listarGuias() {
  // Validar que el usuario tenga el rol cliente.
  await requireRol("cliente");

  const supabase = await createClient();

  try {
    // Consultar las guías activas y sus pasos.
    const { data, error } = await supabase
      .from("guias")
      .select(`
        id,
        titulo,
        guia_pasos (
          orden,
          instruccion
        )
      `)
      .eq("activa", true)
      .order("id", { ascending: true });

    // Controlar errores de Supabase.
    if (error) {
      console.error(
        "[HU15] Error al cargar guías:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_CARGA,
        reintentar: true,
      };
    }

    // Transformar los registros al formato del frontend.
    const guias = (data || []).map((guia) => ({
      id: guia.id,
      titulo: guia.titulo,
      pasos: (guia.guia_pasos || [])
        .sort((a, b) => a.orden - b.orden)
        .map((paso) => paso.instruccion),
    }));

    return {
      ok: true,
      guias,
    };

  } catch (error) {
    console.error(
      "[HU15] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };
  }
}
