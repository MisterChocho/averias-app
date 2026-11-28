"use server";

import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Las seis etapas del embudo, siempre en este orden (igual que en embudo_atencion)
const ETAPAS = ["Reportada", "En diagnóstico", "Pendiente", "Asignada", "En atención", "Cerrada/Resuelta"];

const ERROR_EMBUDO = "No se pudo cargar el embudo. Intenta nuevamente.";
const ERROR_FILTROS = "No se pudieron cargar los filtros. Intenta nuevamente.";

function vacio(valor) {
  return valor === undefined || valor === null || String(valor).trim() === "";
}

// "AAAA-MM-DD" que sea una fecha real; devuelve null si no hay valor y undefined si es inválida
function fechaIso(valor) {
  if (vacio(valor)) return null;
  const texto = String(valor).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return undefined;
  const d = new Date(`${texto}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== texto ? undefined : texto;
}

// Entero positivo; null si no hay valor y undefined si es inválido
function idFiltro(valor) {
  if (vacio(valor)) return null;
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

// Zonas y tipos de avería para las listas desplegables de los filtros
export async function cargarFiltrosEmbudo() {
  await requireRol("gerente");

  const supabase = await createClient();
  const [zonasRes, tiposRes] = await Promise.all([
    supabase.from("zonas").select("id, nombre").order("nombre", { ascending: true }),
    supabase.from("tipos_averia").select("id, nombre").order("nombre", { ascending: true }),
  ]);

  if (zonasRes.error || tiposRes.error) {
    const e = zonasRes.error || tiposRes.error;
    console.error("[embudo] filtros", e.code, e.message);
    return { ok: false, error: ERROR_FILTROS, reintentar: true };
  }

  return { ok: true, zonas: zonasRes.data || [], tipos: tiposRes.data || [] };
}

// Embudo: total por etapa y averías de todas las etapas, según los filtros
export async function cargarEmbudo({ desde, hasta, zonaId, tipoId } = {}) {
  await requireRol("gerente");

  const fDesde = fechaIso(desde);
  const fHasta = fechaIso(hasta);
  const zona = idFiltro(zonaId);
  const tipo = idFiltro(tipoId);

  if (fDesde === undefined || fHasta === undefined) {
    return { ok: false, error: "La fecha indicada no es válida." };
  }
  if (zona === undefined) return { ok: false, error: "La zona indicada no es válida." };
  if (tipo === undefined) return { ok: false, error: "El tipo de avería indicado no es válido." };

  // Las fechas invertidas se rechazan sin consultar la base de datos
  if (fDesde && fHasta && fDesde > fHasta) {
    return { ok: false, error: "La fecha inicial no puede ser posterior a la final." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("embudo_atencion", {
    p_desde: fDesde,
    p_hasta: fHasta,
    p_zona_id: zona,
    p_tipo_id: tipo,
  });

  if (error) {
    console.error("[embudo] cargar", error.code, error.message);
    // Los mensajes de las reglas de la base de datos (P0001) se muestran tal cual
    return error.code === "P0001"
      ? { ok: false, error: error.message }
      : { ok: false, error: ERROR_EMBUDO, reintentar: true };
  }

  const ordenes = (data || [])
    .map((f) => ({
      id: f.averia_id,
      etapa: f.etapa,
      averia: f.averia_codigo,
      orden: f.orden_codigo,
      cliente: f.cliente,
      tipo: f.tipo,
      zona: f.zona,
      tecnico: f.tecnico,
      fecha_registro: f.fecha_registro,
    }))
    .sort((a, b) => {
      const diff = new Date(a.fecha_registro) - new Date(b.fecha_registro);
      return diff !== 0 ? diff : a.averia.localeCompare(b.averia);
    });

  // Siempre las seis etapas, con total cero si no hay averías
  const etapas = ETAPAS.map((nombre) => ({
    nombre,
    total: ordenes.filter((o) => o.etapa === nombre).length,
  }));

  return { ok: true, etapas, ordenes };
}