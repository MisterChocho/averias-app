"use server";

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idCargoValido } from "@/lib/cargos-garantia";

function refrescar(cargoId) {
  revalidatePath("/gerente");
  revalidatePath("/gerente/cargos");
  revalidatePath("/cliente/cargos");
  revalidatePath(`/cliente/avisos/cargos/${cargoId.toLowerCase()}`);
}

// Responde el reclamo del cliente y mantiene el cargo (queda aprobado). Requiere supabase/39_respuesta_reclamo.sql.
export async function mantenerCargo(cargoId, _estado, datos) {
  await requireRol("gerente");
  if (!idCargoValido(cargoId)) return { error: "Selecciona un cargo válido." };
  const respuesta = String(datos?.get?.("respuesta") ?? "").trim();
  if (respuesta.length < 10 || respuesta.length > 300) {
    return { error: "Escribe la respuesta al cliente en 10 a 300 caracteres." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("mantener_cargo", { p_cargo_id: cargoId.toLowerCase(), p_respuesta: respuesta });
  if (error) {
    return { error: error.code === "P0001" ? error.message : "No se pudo responder el reclamo. Intenta nuevamente." };
  }
  refrescar(cargoId);
  return { mantenido: true };
}

// Revierte una aprobación hecha por error, mientras el cargo no se haya facturado.
export async function revertirAprobacion(cargoId) {
  await requireRol("gerente");
  if (!idCargoValido(cargoId)) return { error: "Selecciona un cargo válido." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("revertir_aprobacion", { p_cargo_id: cargoId.toLowerCase() });
  if (error) {
    return { error: error.code === "P0001" ? error.message : "No se pudo revertir la aprobación. Intenta nuevamente." };
  }
  refrescar(cargoId);
  return { revertido: true };
}
