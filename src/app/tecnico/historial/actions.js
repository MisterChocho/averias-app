"use server";
// Historial del técnico: las órdenes que cerró, su cargo fuera de garantía y la calificación del cliente.
// Desde aquí el técnico reporta un cargo marcado por error (supabase/35_reportes_cargo.sql).
import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idCargoValido } from "@/lib/cargos-garantia";

const LIMITE = 50;
const unico = (v) => (Array.isArray(v) ? v[0] : v) ?? null;

export async function cargarHistorialTecnico() {
  const { user } = await requireRol("tecnico");
  const supabase = await createClient();

  const { data: tecnico, error: errorTecnico } = await supabase
    .from("tecnicos").select("id").eq("perfil_id", user.id).maybeSingle();
  if (errorTecnico) return { ok: false, error: "No se pudo cargar tu historial. Intenta nuevamente." };
  if (!tecnico) return { ok: false, error: "Tu cuenta no está vinculada a un técnico." };

  const { data, error } = await supabase
    .from("ordenes")
    .select(`
      id, codigo, fecha_cierre, fecha_asignacion,
      averia:averias ( codigo, fecha_registro, tipo:tipos_averia ( nombre ), cliente:clientes ( nombre_completo ) ),
      atenciones ( id, fecha ),
      evidencias ( id ),
      calificaciones ( puntaje, comentario )
    `)
    .eq("tecnico_id", tecnico.id)
    .eq("estado", "Cerrada")
    .order("fecha_cierre", { ascending: false })
    .limit(LIMITE);
  if (error) {
    console.error("[historial tecnico] ordenes", error.code, error.message);
    return { ok: false, error: "No se pudo cargar tu historial. Intenta nuevamente." };
  }

  // Cargos que registró el técnico (requiere el script 35; si no está, el historial se muestra sin ellos).
  const cargos = new Map();
  let cargosDisponibles = true;
  if (data?.length) {
    const { data: lista, error: errorCargos } = await supabase
      .from("cargos_fuera_garantia")
      .select("id, orden_id, motivo, importe, aprobado_en, aplicado_en, reporte_tecnico, anulado_en, motivo_anulacion")
      .in("orden_id", data.map((o) => o.id));
    if (errorCargos) cargosDisponibles = false;
    for (const c of lista || []) cargos.set(c.orden_id, c);
  }

  const ordenes = (data || []).map((o) => ({
    id: o.id,
    codigo: o.codigo,
    fechaCierre: o.fecha_cierre,
    fechaAsignacion: o.fecha_asignacion,
    fechaReporte: unico(o.averia)?.fecha_registro ?? null,
    fechasAtencion: (o.atenciones || []).map((a) => a?.fecha).filter(Boolean).sort(),
    averia: unico(o.averia),
    atenciones: o.atenciones?.length || 0,
    fotos: o.evidencias?.length || 0,
    calificacion: unico(o.calificaciones),
    cargo: cargos.get(o.id) || null,
  }));
  return { ok: true, ordenes, cargosDisponibles };
}

export async function reportarCargo(cargoId, _estado, datos) {
  await requireRol("tecnico");
  if (!idCargoValido(cargoId)) return { error: "Selecciona un cargo válido." };
  const motivo = String(datos?.get?.("motivo") ?? "").trim();
  if (motivo.length < 10 || motivo.length > 300) return { error: "Explica el error en 10 a 300 caracteres." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reportar_cargo", { p_cargo_id: cargoId.toLowerCase(), p_motivo: motivo });
  if (error) {
    return { error: error.code === "P0001" ? error.message : "No se pudo enviar el reporte. Intenta nuevamente." };
  }
  revalidatePath("/tecnico/historial");
  revalidatePath("/gerente");
  revalidatePath("/gerente/cargos");
  return { reportado: true };
}
