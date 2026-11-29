"use server";

// HU27 · Avisos al cliente por cambios de estado de su orden (JOJO-224 frontend) — Sneider Araneda
// Los avisos los genera la base de datos (trigger) en cada cambio de estado relevante.
import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function listarMisAvisos() {
  await requireRol("cliente");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("avisos")
    .select("id, estado_nuevo, mensaje, leido, fecha, orden:ordenes ( codigo )")
    .order("fecha", { ascending: false })
    .limit(100);

  if (error) {
    console.error("[avisos] listar", error.code, error.message);
    return { ok: false, error: "No se pudieron cargar tus avisos." };
  }
  return { ok: true, avisos: data || [] };
}

export async function marcarAvisosLeidos() {
  await requireRol("cliente");
  const supabase = await createClient();
  const { error } = await supabase.from("avisos").update({ leido: true }).eq("leido", false);
  if (error) {
    console.error("[avisos] marcar", error.code, error.message);
    return { ok: false, error: "No se pudieron marcar como leídos." };
  }
  revalidatePath("/cliente/avisos");
  return { ok: true };
}
