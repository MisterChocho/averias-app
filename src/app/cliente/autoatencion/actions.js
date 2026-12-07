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
        tipo_averia_id,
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
      tipoId: guia.tipo_averia_id,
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

// El cliente confirma que la guía resolvió su problema (cuenta como resuelta sin técnico).
export async function confirmarGuiaResuelta({ tipoId } = {}) {
  await requireRol("cliente");

  const id = Number(tipoId);

  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
    return {
      ok: false,
      error: "No se pudo identificar la guía.",
    };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.rpc(
    "resolver_con_guia_cliente",
    { p_tipo_id: id }
  );

  if (error) {
    console.error(
      "[HU15] Error al confirmar la guía:",
      error.code,
      error.message
    );

    return {
      ok: false,
      error:
        error.code === "P0001"
          ? error.message
          : "No se pudo guardar tu respuesta. Intenta nuevamente.",
    };
  }

  return {
    ok: true,
    codigo: data.codigo,
  };
}