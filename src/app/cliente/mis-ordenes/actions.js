"use server";

// HU17 · Cancelar orden · HU18 · Estado y fecha · HU19 · Calificar (cliente).
// NOTA: usa las políticas RLS (ordenes_cliente_cancelar, calificaciones_insertar).
// Si Luis entrega RPCs (cancelar_orden_cliente, calificar_orden), solo cambia el cuerpo de cada función.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

const MENSAJE_ERROR = "No se pudo completar la operación. Intenta nuevamente.";

export async function listarMisOrdenes() {
  await requireRol("cliente");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ordenes")
    .select(
      "id, codigo, estado, fecha_registro, fecha_programada, horario_preferido, direccion_atencion, motivo_cancelacion, averias(codigo, descripcion, tipos_averia(nombre)), calificaciones(puntaje, comentario)"
    )
    .order("fecha_registro", { ascending: false });
  if (error) {
    console.error("[mis-ordenes] listar", error.code, error.message);
    return { ok: false, error: "No se pudieron cargar tus órdenes." };
  }
  return { ok: true, ordenes: data || [] };
}

export async function cancelarMiOrden({ ordenId, motivo }) {
  const { perfil } = await requireRol("cliente");
  if (!motivo || !motivo.trim()) {
    return { ok: false, errores: { motivo: "Cuéntanos el motivo de la cancelación" } };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ordenes")
    .update({
      estado: "Cancelada",
      motivo_cancelacion: motivo.trim(),
      cancelado_por: perfil.id,
      fecha_cancelacion: new Date().toISOString(),
    })
    .eq("id", ordenId)
    .in("estado", ["Pendiente", "Asignada"])
    .select("codigo");
  if (error) {
    console.error("[mis-ordenes] cancelar", error.code, error.message);
    return { ok: false, error: MENSAJE_ERROR };
  }
  if (!data?.length) {
    return { ok: false, error: "Esta orden ya no se puede cancelar (el técnico ya está atendiéndola o fue cerrada)." };
  }
  revalidatePath("/cliente/mis-ordenes");
  return { ok: true, codigo: data[0].codigo };
}

export async function calificarOrden({ ordenId, puntaje, comentario }) {
  await requireRol("cliente");
  const p = Number(puntaje);
  if (!p || p < 1 || p > 5) return { ok: false, errores: { puntaje: "Elige de 1 a 5 estrellas" } };
  const supabase = await createClient();
  const { error } = await supabase.from("calificaciones").insert({
    orden_id: ordenId,
    puntaje: p,
    comentario: comentario?.trim() || null,
  });
  if (error) {
    console.error("[mis-ordenes] calificar", error.code, error.message);
    return {
      ok: false,
      error: error.code === "23505" ? "Ya calificaste esta orden." : MENSAJE_ERROR,
    };
  }
  revalidatePath("/cliente/mis-ordenes");
  return { ok: true };
}
