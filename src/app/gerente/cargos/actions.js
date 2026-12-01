"use server";

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { importeValido, leerConfirmaciones } from "@/lib/cargos-garantia";

export async function guardarTarifa(_estado, datos) {
  await requireRol("gerente");
  const desactivar = datos.get("modo") === "desactivar";
  const importe = desactivar ? null : importeValido(datos.get("importe"));
  if (!desactivar && !importe) return { error: "Ingresa un monto positivo con hasta dos decimales." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("tarifa_fuera_garantia")
    .update({ importe }).eq("id", true).select("id").maybeSingle();
  if (error || !data) return { error: "No se pudo guardar la tarifa." };

  revalidatePath("/gerente/cargos");
  revalidatePath("/tecnico/mis-ordenes/cerrar");
  return { mensaje: desactivar ? "Tarifa desactivada para nuevas atenciones." : "Tarifa actualizada." };
}

export async function confirmarRecibos(_estado, datos) {
  await requireRol("gerente");
  const confirmaciones = leerConfirmaciones(datos.get("confirmaciones"));
  if (!confirmaciones) return { error: "Revisa el formato del lote. Ingresa de 1 a 500 filas con ID, número de recibo y periodo AAAA-MM." };

  const supabase = await createClient();
  const { data: total, error } = await supabase.rpc("confirmar_cargos_facturados", { p_confirmaciones: confirmaciones });
  if (error) return { error: error.code === "P0001" ? error.message : "No se pudo registrar la confirmación de facturación." };

  revalidatePath("/gerente");
  revalidatePath("/gerente/cargos");
  revalidatePath("/cliente/avisos");
  return { mensaje: `${total} ${total === 1 ? "cargo vinculado" : "cargos vinculados"} a recibos. Las confirmaciones ya registradas se conservan.` };
}
