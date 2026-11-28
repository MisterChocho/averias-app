"use server";

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const ERROR_TIEMPOS = "No se pudieron cargar los tiempos. Intenta nuevamente.";
const ERROR_FILTROS = "No se pudieron cargar los filtros. Intenta nuevamente.";
const ERROR_META = "No se pudo guardar la meta. Intenta nuevamente.";
const META_MAYOR_QUE_CERO = "La meta debe ser mayor que cero.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function vacio(valor) {
  return valor === undefined || valor === null || String(valor).trim() === "";
}

// Entero positivo; null si no hay valor y undefined si es inválido
function idFiltro(valor) {
  if (vacio(valor)) return null;
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

// Uuid; null si no hay valor y undefined si es inválido
function uuidFiltro(valor) {
  if (vacio(valor)) return null;
  const texto = String(valor).trim();
  return UUID.test(texto) ? texto : undefined;
}

// numeric de PostgreSQL llega como número o como texto; null se conserva
function numero(valor) {
  if (valor === null || valor === undefined) return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

// Técnicos, zonas y tipos de avería para las listas desplegables de los filtros
export async function cargarFiltrosTiempos() {
  await requireRol("gerente");

  const supabase = await createClient();
  const [tecnicosRes, zonasRes, tiposRes] = await Promise.all([
    supabase.from("tecnicos").select("id, nombre_completo").order("nombre_completo", { ascending: true }),
    supabase.from("zonas").select("id, nombre").order("nombre", { ascending: true }),
    supabase.from("tipos_averia").select("id, nombre").order("nombre", { ascending: true }),
  ]);

  const fallo = tecnicosRes.error || zonasRes.error || tiposRes.error;
  if (fallo) {
    console.error("[tiempos] filtros", fallo.code, fallo.message);
    return { ok: false, error: ERROR_FILTROS, reintentar: true };
  }

  return {
    ok: true,
    tecnicos: (tecnicosRes.data || []).map((t) => ({ id: t.id, nombre: t.nombre_completo })),
    zonas: zonasRes.data || [],
    tipos: tiposRes.data || [],
  };
}

// Tiempo promedio total y por etapa de las órdenes «Cerrada», con la meta y si se cumple
export async function cargarTiempos({ tecnicoId, zonaId, tipoId } = {}) {
  await requireRol("gerente");

  const tecnico = uuidFiltro(tecnicoId);
  const zona = idFiltro(zonaId);
  const tipo = idFiltro(tipoId);
  if (tecnico === undefined) return { ok: false, error: "El técnico indicado no es válido." };
  if (zona === undefined) return { ok: false, error: "La zona indicada no es válida." };
  if (tipo === undefined) return { ok: false, error: "El tipo de avería indicado no es válido." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("tiempos_atencion", {
    p_tecnico_id: tecnico,
    p_zona_id: zona,
    p_tipo_id: tipo,
  });

  if (error) {
    console.error("[tiempos] cargar", error.code, error.message);
    // Los mensajes de las reglas de la base de datos (P0001) se muestran tal cual
    return error.code === "P0001"
      ? { ok: false, error: error.message }
      : { ok: false, error: ERROR_TIEMPOS, reintentar: true };
  }

  const fila = (Array.isArray(data) ? data[0] : data) || {};
  const total = numero(fila.horas_total);
  const meta = numero(fila.meta);

  return {
    ok: true,
    tiempos: {
      ordenes: Number(fila.ordenes) || 0,
      total,
      etapas: [
        { nombre: "Reportada y En diagnóstico", horas: numero(fila.horas_antes_orden) },
        { nombre: "Pendiente", horas: numero(fila.horas_pendiente) },
        { nombre: "Asignada", horas: numero(fila.horas_asignada) },
        { nombre: "En atención", horas: numero(fila.horas_atencion) },
      ],
      meta,
      // «Cumple» si el total promedio es igual o menor que la meta; null si falta alguno de los dos
      cumple: total !== null && meta !== null ? total <= meta : null,
    },
  };
}

// El gerente define la meta de tiempo total de solución, en horas (mayor que cero)
export async function guardarMeta({ horas } = {}) {
  await requireRol("gerente");

  // Acepta coma o punto decimal («26,5» o «26.5»)
  const horasNumero = typeof horas === "string" ? Number(horas.trim().replace(",", ".") || NaN) : Number(horas);
  if (vacio(horas) || !Number.isFinite(horasNumero) || horasNumero <= 0) {
    return { ok: false, error: META_MAYOR_QUE_CERO };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("guardar_parametro", {
    p_clave: "meta_horas_solucion",
    p_valor: horasNumero,
  });

  if (error) {
    console.error("[tiempos] meta", error.code, error.message);
    return { ok: false, error: error.code === "P0001" ? error.message : ERROR_META };
  }

  revalidatePath("/gerente/tiempos");
  return {
    ok: true,
    mensaje: `Meta guardada: ${horasNumero.toLocaleString("es-PE", { maximumFractionDigits: 2 })} h.`,
  };
}