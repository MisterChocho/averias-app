"use server";

// JOJO-216 · HU26 - Catálogo de zonas de cobertura.

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const RUTA = "/gerente/zonas/catalogo";

const ERROR_CARGA =
  "No se pudo cargar el catálogo de zonas. Intenta nuevamente.";

const ERROR_GUARDADO =
  "No se pudo guardar la zona. Intenta nuevamente.";

// Actualizar las pantallas relacionadas.
function actualizarRutas() {
  revalidatePath(RUTA);
  revalidatePath("/gerente/zonas");
  revalidatePath("/gerente/tecnicos");
  revalidatePath("/agente/ordenes");
  revalidatePath("/tecnico/disponibles");
  revalidatePath("/tecnico/mis-ordenes");
}

// Obtener mensajes de error de Supabase.
function mensajeDe(error) {
  if (error.code === "23505") {
    return "Ya existe una zona con ese nombre.";
  }

  if (error.code === "P0001") {
    return error.message;
  }

  return ERROR_GUARDADO;
}

// =========================================================
// Consultar el catálogo de zonas.
// =========================================================

export async function listarCatalogoZonas() {
  await requireRol("gerente");

  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("zonas")
      .select("id, nombre, activa")
      .order("nombre", { ascending: true });

    if (error) {
      console.error(
        "[HU26] Error al listar zonas:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_CARGA,
        reintentar: true,
      };
    }

    return {
      ok: true,
      zonas: data || [],
    };

  } catch (error) {
    console.error("[HU26]", error.message);

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };
  }
}

// =========================================================
// Crear o editar una zona.
// =========================================================

export async function guardarZona({
  zonaId,
  nombre,
} = {}) {
  await requireRol("gerente");

  const texto =
    typeof nombre === "string"
      ? nombre.trim()
      : "";

  const errores = {};

  if (!texto) {
    errores.nombre =
      "Escribe el nombre de la zona.";
  } else if ([...texto].length > 60) {
    errores.nombre =
      "El nombre no puede pasar de 60 caracteres.";
  }

  const esNueva =
    zonaId === null ||
    zonaId === undefined ||
    zonaId === "";

  const id = esNueva
    ? null
    : Number(zonaId);

  if (
    !esNueva &&
    (
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647
    )
  ) {
    return {
      ok: false,
      error: "La zona no existe.",
    };
  }

  if (Object.keys(errores).length > 0) {
    return {
      ok: false,
      error: errores.nombre,
      errores,
    };
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "guardar_zona",
      {
        p_zona_id: id,
        p_nombre: texto,
      }
    );

    if (error) {
      console.error(
        "[HU26] Error al guardar zona:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: mensajeDe(error),
      };
    }

    actualizarRutas();

    return {
      ok: true,
      zona: data,
      mensaje: esNueva
        ? "Zona creada correctamente."
        : "Zona actualizada correctamente.",
    };

  } catch (error) {
    console.error("[HU26]", error.message);

    return {
      ok: false,
      error: ERROR_GUARDADO,
    };
  }
}

// =========================================================
// Activar o desactivar una zona.
// =========================================================

export async function cambiarEstadoZona({
  zonaId,
  activa,
} = {}) {
  await requireRol("gerente");

  const id = Number(zonaId);

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    id > 2147483647
  ) {
    return {
      ok: false,
      error: "La zona no existe.",
    };
  }

  if (typeof activa !== "boolean") {
    return {
      ok: false,
      error: "Indica el estado de la zona.",
    };
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.rpc(
      "cambiar_estado_zona",
      {
        p_zona_id: id,
        p_activa: activa,
      }
    );

    if (error) {
      console.error(
        "[HU26] Error al cambiar estado:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: mensajeDe(error),
      };
    }

    actualizarRutas();

    return {
      ok: true,
      mensaje: activa
        ? "Zona activada correctamente."
        : "Zona desactivada correctamente.",
    };

  } catch (error) {
    console.error("[HU26]", error.message);

    return {
      ok: false,
      error: ERROR_GUARDADO,
    };
  }
}
