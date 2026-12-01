"use server";

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { datosRecibo, idCargoValido, importeValido, leerConfirmaciones } from "@/lib/cargos-garantia";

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

export async function aprobarCargo(cargoId) {
  await requireRol("gerente");
  if (!idCargoValido(cargoId)) return { error: "Selecciona un cargo válido." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("aprobar_cargo", { p_cargo_id: cargoId.toLowerCase() });
  if (error || typeof data !== "boolean") {
    return { error: error?.code === "P0001" ? error.message : "No se pudo aprobar el cargo. Intenta nuevamente." };
  }

  revalidatePath("/gerente");
  revalidatePath("/gerente/cargos");
  revalidatePath("/cliente/avisos");
  revalidatePath(`/cliente/avisos/cargos/${cargoId.toLowerCase()}`);
  return { aprobado: true };
}

async function guardarConfirmaciones(supabase, confirmaciones) {
  const { data: total, error } = await supabase.rpc("confirmar_cargos_facturados", { p_confirmaciones: confirmaciones });
  if (error) return { error: error.code === "P0001" ? error.message : "No se pudo vincular el recibo. Intenta nuevamente." };

  revalidatePath("/gerente");
  revalidatePath("/gerente/cargos");
  revalidatePath("/cliente/avisos");
  // Una confirmación de Facturación también puede cerrar la revisión de un cargo anterior.
  revalidatePath("/cliente/avisos/cargos/[id]", "page");
  return { total };
}

export async function registrarRecibo(cargoId, datos) {
  await requireRol("gerente");
  if (!idCargoValido(cargoId)) return { error: "Selecciona un cargo válido." };

  const recibo = datosRecibo(datos.get("numero_recibo"), datos.get("periodo_recibo"));
  if (!recibo) return { error: "Verifica el número de recibo y el periodo en formato AAAA-MM." };

  const supabase = await createClient();
  const resultado = await guardarConfirmaciones(supabase, [{ cargo_id: cargoId.toLowerCase(), ...recibo }]);
  if (resultado.error) return resultado;
  return { mensaje: resultado.total === 1 ? "Recibo vinculado." : "Este recibo ya estaba vinculado." };
}

export async function confirmarRecibos(_estado, datos) {
  await requireRol("gerente");
  const { confirmaciones, error: errorFormato } = leerConfirmaciones(datos.get("confirmaciones"));
  if (errorFormato) return { error: errorFormato };

  const supabase = await createClient();
  const codigos = [...new Set(confirmaciones.map((fila) => fila.orden).filter(Boolean))];
  const cargoPorOrden = new Map();
  for (let i = 0; i < codigos.length; i += 100) {
    const { data, error } = await supabase.from("cargos_fuera_garantia")
      .select("id,codigo_orden").in("codigo_orden", codigos.slice(i, i + 100));
    if (error) return { error: "No se pudieron consultar las órdenes del lote. Vuelve a intentarlo." };
    for (const cargo of data) {
      cargoPorOrden.set(cargo.codigo_orden, cargoPorOrden.has(cargo.codigo_orden) ? null : cargo.id);
    }
  }

  const lote = new Map();
  for (const { fila, cargo_id, orden, numero_recibo, periodo_recibo } of confirmaciones) {
    const id = orden ? cargoPorOrden.get(orden) : cargo_id;
    if (!id) return { error: `La orden ${orden} de la fila ${fila} no identifica un cargo único. Revisa la referencia.` };
    if (cargo_id && cargo_id !== id) return { error: `El ID del cargo de la fila ${fila} no corresponde a la orden ${orden}.` };
    const previa = lote.get(id);
    if (previa && (previa.numero_recibo !== numero_recibo || previa.periodo_recibo !== periodo_recibo)) {
      return { error: `Las filas ${previa.fila} y ${fila} asignan recibos o periodos distintos al mismo cargo.` };
    }
    lote.set(id, { fila, cargo_id: id, numero_recibo, periodo_recibo });
  }

  const filas = [...lote.values()].map(({ cargo_id, numero_recibo, periodo_recibo }) => ({ cargo_id, numero_recibo, periodo_recibo }));
  const { total, error } = await guardarConfirmaciones(supabase, filas);
  if (error) return { error };
  const registrados = lote.size - total;
  const mensaje = `${total} ${total === 1 ? "cargo vinculado" : "cargos vinculados"} a recibos.`;
  return { mensaje: registrados ? `${mensaje} ${registrados} ${registrados === 1 ? "ya estaba confirmado" : "ya estaban confirmados"}.` : mensaje };
}
