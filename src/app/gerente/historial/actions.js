"use server";

// HU29 · Historial de cambios de una orden (JOJO-238 frontend) — Sneider Araneda
// Solo lectura: el historial lo escribe la base de datos (trigger) y nadie lo edita ni lo borra.
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const SELECT_ORDEN = `
  id, codigo, estado, fecha_registro, fecha_visita, franja,
  averia:averias ( codigo, tipo:tipos_averia ( nombre ), cliente:clientes ( nombre_completo ) ),
  tecnico:tecnicos ( nombre_completo )
`;

// Órdenes recientes para elegir una
export async function listarOrdenesRecientes() {
  await requireRol("gerente");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ordenes")
    .select("id, codigo, estado, fecha_registro, averia:averias ( cliente:clientes ( nombre_completo ) )")
    .order("fecha_registro", { ascending: false })
    .limit(20);
  if (error) {
    console.error("[historial] recientes", error.code, error.message);
    return { ok: false, error: "No se pudieron cargar las órdenes.", ordenes: [] };
  }
  return { ok: true, ordenes: data || [] };
}

// Orden (por código, ej. OR-000013) con su historial, del más reciente al más antiguo
export async function cargarHistorialOrden(codigo) {
  await requireRol("gerente");
  const cod = String(codigo || "").trim().toUpperCase();
  if (!cod) return { ok: false, error: "Escribe el código de la orden." };

  const supabase = await createClient();
  const { data: orden, error } = await supabase.from("ordenes").select(SELECT_ORDEN).eq("codigo", cod).maybeSingle();
  if (error) {
    console.error("[historial] orden", error.code, error.message);
    return { ok: false, error: "No se pudo buscar la orden. Intenta nuevamente.", reintentar: true };
  }
  if (!orden) return { ok: false, error: "No existe una orden con ese código." };

  const { data: cambios, error: errH } = await supabase
    .from("historial_orden")
    .select("id, campo, valor_anterior, valor_nuevo, motivo, fecha, usuario:perfiles ( nombre_completo, rol )")
    .eq("orden_id", orden.id)
    .order("fecha", { ascending: false })
    .order("id", { ascending: false });
  if (errH) {
    console.error("[historial] cambios", errH.code, errH.message);
    return { ok: false, error: "No se pudo cargar el historial de la orden.", reintentar: true };
  }

  return { ok: true, orden, cambios: cambios || [] };
}