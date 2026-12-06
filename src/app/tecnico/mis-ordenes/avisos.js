"use server";
// Avisos para el técnico: la base de datos los guarda cuando el agente o el cliente cancelan
// o modifican una de sus órdenes (tabla notificaciones). Aquí se muestran y se marcan como leídos.
import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function listarAvisosTecnico() {
  try {
    await requireRol("tecnico");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("notificaciones")
      .select("id, mensaje, fecha")
      .eq("leida", false)
      .order("fecha", { ascending: false })
      .limit(10);
    if (error) {
      console.error("[avisos tecnico] listar", error.code, error.message);
      return [];
    }
    return (data || []).filter((a) => typeof a?.mensaje === "string");
  } catch {
    return [];
  }
}

export async function marcarAvisosLeidos() {
  await requireRol("tecnico");
  const supabase = await createClient();
  const { error } = await supabase.from("notificaciones").update({ leida: true }).eq("leida", false);
  if (error) {
    console.error("[avisos tecnico] marcar", error.code, error.message);
    return { ok: false, error: "No se pudieron marcar los avisos. Intenta nuevamente." };
  }
  revalidatePath("/tecnico/mis-ordenes");
  return { ok: true };
}
