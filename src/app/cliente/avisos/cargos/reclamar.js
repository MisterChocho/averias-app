"use server";
// El cliente reclama un cargo fuera de garantía (supabase/36_devolver_orden_y_reclamo.sql).
import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idCargoValido } from "@/lib/cargos-garantia";

export async function reclamarCargo(cargoId, _estado, datos) {
  await requireRol("cliente");
  if (!idCargoValido(cargoId)) return { error: "El cargo no existe." };
  const motivo = String(datos?.get?.("motivo") ?? "").trim();
  if (motivo.length < 10 || motivo.length > 300) return { error: "Cuéntanos el motivo en 10 a 300 caracteres." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reclamar_cargo", { p_cargo_id: cargoId.toLowerCase(), p_motivo: motivo });
  if (error) {
    return { error: error.code === "P0001" ? error.message : "No se pudo enviar el reclamo. Intenta nuevamente." };
  }
  revalidatePath("/cliente/cargos");
  revalidatePath(`/cliente/avisos/cargos/${cargoId.toLowerCase()}`);
  revalidatePath("/gerente");
  revalidatePath("/gerente/cargos");
  return { reclamado: true };
}
