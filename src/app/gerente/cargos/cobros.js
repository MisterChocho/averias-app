"use server";
// Lista de cobros por problema (cambio de router, de cable…): el técnico elige uno al cerrar la orden.
import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { importeValido } from "@/lib/cargos-garantia";

export async function guardarCobro(_estado, datos) {
  await requireRol("gerente");
  const id = Number(datos.get("id"));
  const nuevo = !datos.get("id");
  const concepto = String(datos.get("concepto") ?? "").trim();
  const importe = importeValido(datos.get("importe"));
  const activo = datos.get("modo") === "desactivar" ? false : true;

  if (nuevo && (concepto.length < 3 || concepto.length > 80)) return { error: "El concepto debe tener de 3 a 80 caracteres." };
  if (!nuevo && !Number.isInteger(id)) return { error: "Selecciona un cobro válido." };
  if (!importe && datos.get("modo") !== "desactivar") return { error: "Ingresa un monto positivo con hasta dos decimales." };

  const supabase = await createClient();
  const { error } = nuevo
    ? await supabase.from("cobros_fuera_garantia").insert({ concepto, importe })
    : await supabase.from("cobros_fuera_garantia").update({ ...(importe && { importe }), activo }).eq("id", id);
  if (error) {
    return { error: error.code === "23505" ? "Ya existe un cobro con ese concepto." : "No se pudo guardar el cobro. Intenta nuevamente." };
  }

  revalidatePath("/gerente/cargos");
  revalidatePath("/tecnico/mis-ordenes/cerrar");
  return { mensaje: nuevo ? "Cobro agregado." : activo ? "Cobro actualizado." : "Cobro desactivado." };
}
