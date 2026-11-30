"use server";

// =========================================================
// JOJO-223 · HU27 - Avisos al cliente
// =========================================================

import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

const ERROR_CARGA =
  "No se pudieron cargar tus avisos. Intenta nuevamente.";

// =========================================================
// Consultar el historial de avisos del cliente.
// =========================================================

export async function listarAvisos() {

  // Validar sesion y rol del usuario.
  await requireRol("cliente");

  try {

    const supabase = await createClient();

    // Consultar los avisos del cliente.
    // Las politicas RLS restringen los resultados.

    const { data, error } = await supabase
      .from("avisos_cliente")
      .select(`
        id,
        orden_id,
        mensaje,
        estado_nuevo,
        fecha,
        orden:ordenes (
          codigo
        )
      `)
      .order("fecha", {
        ascending: false,
      })
      .order("id", {
        ascending: false,
      });

    // Controlar errores de consulta.

    if (error) {

      console.error(
        "[HU27] Error al cargar avisos:",
        error.code,
        error.message
      );

      return {
        ok: false,
        error: ERROR_CARGA,
        reintentar: true,
      };

    }

    // Adaptar los datos al contrato del frontend.

    const avisos = (data || []).map((aviso) => {

      const orden = Array.isArray(aviso.orden)
        ? aviso.orden[0]
        : aviso.orden;

      return {
        id: aviso.id,
        orden_id: aviso.orden_id,
        mensaje: aviso.mensaje,
        estado_nuevo: aviso.estado_nuevo,
        fecha: aviso.fecha,
        orden: {
          codigo: orden?.codigo ?? null,
        },
      };

    });

    return {
      ok: true,
      avisos,
    };

  } catch (error) {

    console.error(
      "[HU27] Error inesperado:",
      error.message
    );

    return {
      ok: false,
      error: ERROR_CARGA,
      reintentar: true,
    };

  }
}
