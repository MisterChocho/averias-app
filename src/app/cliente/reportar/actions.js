"use server";

// JOJO-153 · HU16 - Reportar una avería en línea.

import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const ERROR_CARGA =
  "No se pudieron cargar los tipos de avería. Intenta nuevamente.";

const ERROR_REGISTRO =
  "No se pudo registrar la avería. Intenta nuevamente.";

// Obtener el mensaje de error de la función SQL.
function mensajeDe(error) {
  return error.code === "P0001"
    ? error.message
    : ERROR_REGISTRO;
}

// Cargar los tipos de avería activos.
export async function cargarTiposAveria() {
  await requireRol("cliente");

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("tipos_averia")
    .select("id, nombre, requiere_tecnico")
    .eq("activo", true)
    .order("nombre", { ascending: true });

  if (error) {
    console.error(
      "[HU16] Error al cargar tipos:",
      error.code,
      error.message
    );

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };
  }

  // «Otro» siempre va al final de la lista.
  const tipos = [...(data || [])].sort(
    (x, y) => (x.nombre === "Otro") - (y.nombre === "Otro")
  );

  return {
    ok: true,
    tipos,
  };
}

// Registrar una avería mediante la función RPC.
export async function registrarAveriaCliente({
  tipoId,
  descripcion,
} = {}) {
  await requireRol("cliente");

  // Validar los datos recibidos.
  const errores = {};
  const id = Number(tipoId);

  if (
    !tipoId ||
    !Number.isInteger(id) ||
    id <= 0 ||
    id > 2147483647
  ) {
    errores.tipo = "Elige el tipo de avería.";
  }

  if (
    typeof descripcion !== "string" ||
    !descripcion.trim()
  ) {
    errores.descripcion = "Describe la avería.";
  }

  if (Object.keys(errores).length > 0) {
    return {
      ok: false,
      error: errores.tipo || errores.descripcion,
      errores,
    };
  }

  const supabase = await createClient();

  // Ejecutar la función SQL de JOJO-152.
  const { data, error } = await supabase.rpc(
    "registrar_averia_cliente",
    {
      p_tipo_id: id,
      p_descripcion: descripcion.trim(),
    }
  );

  if (error) {
    console.error(
      "[HU16] Error al registrar avería:",
      error.code,
      error.message
    );

    return {
      ok: false,
      error: mensajeDe(error),
    };
  }

  // Actualizar la ruta del reporte.
  revalidatePath("/cliente/reportar");

  // Devolver la confirmación al frontend.
  return {
    ok: true,
    id: data.id,
    codigo: data.codigo,
    estado: data.estado,
    mensaje: "La avería se registró correctamente.",
    averia: data,
  };
}

// Funciones de compatibilidad con el frontend existente.

export async function listarTiposCliente() {
  return cargarTiposAveria();
}

export async function reportarAveria(datos) {
  return registrarAveriaCliente(datos);
}