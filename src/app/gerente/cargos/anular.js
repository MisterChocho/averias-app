"use server";

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idCargoValido } from "@/lib/cargos-garantia";

// Anula un cargo que aún no se aprobó (por ejemplo, cuando el técnico reportó un error).
// Requiere supabase/35_reportes_cargo.sql.
export async function anularCargo(cargoId, _estado, datos) {
  await requireRol("gerente");
  if (!idCargoValido(cargoId)) return { error: "Selecciona un cargo válido." };
  const motivo = String(datos?.get?.("motivo") ?? "").trim();
  if (motivo.length < 10 || motivo.length > 300) {
    return { error: "Indica el motivo de la anulación en 10 a 300 caracteres." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("anular_cargo", { p_cargo_id: cargoId.toLowerCase(), p_motivo: motivo });
  if (error) {
    return { error: error.code === "P0001" ? error.message : "No se pudo anular el cargo. Intenta nuevamente." };
  }

  revalidatePath("/gerente");
  revalidatePath("/gerente/cargos");
  revalidatePath("/cliente/avisos");
  revalidatePath("/cliente/cargos");
  revalidatePath("/tecnico/historial");
  return { anulado: true };
}
