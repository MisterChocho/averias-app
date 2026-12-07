"use server";

// HU14 · Cerrar orden (JOJO-97 frontend) — Sneider Araneda
//
// Reglas (criterios de aceptación):
//  - Solo se cierran órdenes del técnico que ya tengan la atención registrada.
//  - Se necesita al menos una fotografía como evidencia (el archivo se sube al bucket «evidencias»
//    desde el navegador; aquí solo se registra su ruta).
//  - Al cerrar, la orden pasa a «Cerrada» y se guarda la fecha y hora de cierre.

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { importeValido } from "@/lib/cargos-garantia";

async function tecnicoActual(supabase, userId) {
  const { data } = await supabase
    .from("tecnicos")
    .select("id, estado")
    .eq("perfil_id", userId)
    .maybeSingle();
  return data;
}

// Valida que la orden sea del técnico, esté «En atención» y tenga atención registrada
async function validarOrden(supabase, tecnico, ordenId) {
  const { data: orden, error } = await supabase
    .from("ordenes")
    .select(`
      id, codigo, estado, tecnico_id, direccion_atencion,
      averia:averias ( codigo, descripcion, tipo_averia_id, tipo:tipos_averia ( nombre ), cliente:clientes ( nombre_completo ) ),
      atenciones ( diagnostico, solucion, fecha )
    `)
    .eq("id", ordenId)
    .maybeSingle();

  if (error) {
    console.error("[cerrar] cargar", error.code, error.message);
    return { ok: false, error: "No se pudo cargar la orden. Intenta nuevamente." };
  }
  if (!orden) return { ok: false, error: "La orden no existe." };
  if (orden.tecnico_id !== tecnico.id) {
    return { ok: false, error: "Solo puedes cerrar órdenes asignadas a ti." };
  }
  if (orden.estado === "Cerrada") return { ok: false, error: "Esta orden ya está cerrada." };
  if (orden.estado !== "En atención" || !orden.atenciones || orden.atenciones.length === 0) {
    return { ok: false, error: "Primero registra la atención de la orden para poder cerrarla." };
  }
  return { ok: true, orden };
}

// ---------------------------------------------------------------------
// Datos de la orden para la pantalla de cierre
// ---------------------------------------------------------------------
export async function cargarOrdenParaCierre(ordenId) {
  const { user } = await requireRol("tecnico");
  if (!ordenId) return { ok: false, error: "No se indicó la orden." };

  const supabase = await createClient();
  const tecnico = await tecnicoActual(supabase, user.id);
  if (!tecnico || tecnico.estado !== "Activo") {
    return { ok: false, error: "Tu cuenta de técnico no está activa." };
  }

  const r = await validarOrden(supabase, tecnico, ordenId);
  if (!r.ok) return r;
  const { data: tarifa, error: errorTarifa } = await supabase
    .from("tarifa_fuera_garantia").select("importe").eq("id", true).maybeSingle();
  // Lista de cobros por problema (si el script 37 no se ejecutó, solo se usa la tarifa general).
  let cobros = [];
  try {
    const lista = await supabase.from("cobros_fuera_garantia")
      .select("id, concepto, importe, tipo_averia_id").eq("activo", true).order("concepto");
    if (!lista.error && Array.isArray(lista.data)) cobros = lista.data;
  } catch {
    cobros = [];
  }
  const o = r.orden;
  return {
    ok: true,
    orden: {
      id: o.id,
      codigo: o.codigo,
      estado: o.estado,
      direccion: o.direccion_atencion,
      averia: o.averia?.codigo,
      tipo: o.averia?.tipo?.nombre,
      tipoId: o.averia?.tipo_averia_id ?? null,
      descripcion: o.averia?.descripcion,
      cliente: o.averia?.cliente?.nombre_completo,
    },
    atenciones: o.atenciones.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha)),
    tarifa: tarifa?.importe ?? null,
    cobros,
    errorTarifa: Boolean(errorTarifa),
  };
}

// ---------------------------------------------------------------------
// Cerrar la orden: registra las evidencias y pasa la orden a «Cerrada»
// ---------------------------------------------------------------------
export async function cerrarOrden({ ordenId, rutas, cargo } = {}) {
  await requireRol("tecnico");
  if (!ordenId) return { ok: false, error: "No se indicó la orden." };

  const lista = Array.isArray(rutas) ? rutas.filter((r) => typeof r === "string" && r.trim()) : [];
  if (lista.length === 0) return { ok: false, error: "Adjunta al menos una fotografía como evidencia." };
  // Las fotos deben estar en la carpeta de esta orden dentro del bucket
  if (lista.length > 5 || lista.length !== rutas.length || new Set(lista).size !== lista.length
    || lista.some((r) => !r.startsWith(`${ordenId}/`) || r.includes(".."))) {
    return { ok: false, error: "Las fotografías no corresponden a esta orden." };
  }

  const motivo = typeof cargo?.motivo === "string" ? cargo.motivo.trim() : "";
  const importe = importeValido(cargo?.importeEsperado);
  if (cargo != null && (motivo.length < 10 || motivo.length > 500 || !importe)) {
    return { ok: false, error: "Indica el motivo del cargo (de 10 a 500 caracteres) y verifica la tarifa." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cerrar_orden_con_cobertura", {
    p_orden_id: ordenId,
    p_rutas: lista,
    p_motivo: cargo == null ? null : motivo,
    p_importe_esperado: importe,
  });
  if (error?.code === "P0001") return { ok: false, error: error.message };
  if (error || !data?.codigo) {
    if (error) console.error("[cerrar] cierre", error.code);
    return { ok: false, error: "No se pudo cerrar la orden. Intenta nuevamente." };
  }

  revalidatePath("/tecnico/mis-ordenes");
  revalidatePath("/tecnico/disponibles");
  revalidatePath("/cliente/avisos");
  revalidatePath("/cliente/cargos");
  if (cargo != null) {
    revalidatePath("/gerente/cargos");
    revalidatePath("/gerente");
  }
  return { ok: true, codigo: data.codigo };
}
