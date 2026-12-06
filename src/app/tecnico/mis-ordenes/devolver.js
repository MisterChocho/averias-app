"use server";
// El técnico devuelve una orden que tomó por error (Asignada y sin atención): vuelve a «Pendiente»
// para que otro técnico de la zona la tome. Requiere supabase/36_devolver_orden_y_reclamo.sql.
import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function devolverOrden(ordenId) {
  await requireRol("tecnico");
  if (typeof ordenId !== "string" || !UUID.test(ordenId)) return { ok: false, error: "La orden no existe." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("devolver_orden", { p_orden_id: ordenId });
  if (error) {
    return { ok: false, error: error.code === "P0001" ? error.message : "No se pudo devolver la orden. Intenta nuevamente." };
  }
  revalidatePath("/tecnico/mis-ordenes");
  revalidatePath("/tecnico/disponibles");
  return { ok: true };
}
