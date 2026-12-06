"use server";
// Auditoría de evidencias (gerente): fotos, diagnóstico y solución de las órdenes cerradas, por técnico,
// con alerta cuando un técnico repite el mismo texto en órdenes distintas.
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fotosRepetidas, textosRepetidos } from "@/lib/auditoria";

const LIMITE_ORDENES = 30;
const LIMITE_ATENCIONES = 500;
const LIMITE_HISTORICO = 2000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODIGO = /^OR-\d{1,10}$/i;

const unico = (v) => (Array.isArray(v) ? v[0] : v) ?? null;

export async function listarTecnicosAuditoria() {
  await requireRol("gerente");
  const supabase = await createClient();
  const { data, error } = await supabase.from("tecnicos").select("id, nombre_completo").order("nombre_completo");
  if (error) return { ok: false, tecnicos: [] };
  return { ok: true, tecnicos: data || [] };
}

export async function cargarAuditoria({ tecnico, orden } = {}) {
  await requireRol("gerente");
  const supabase = await createClient();

  let consulta = supabase
    .from("ordenes")
    .select(`
      id, codigo, fecha_cierre, tecnico_id,
      tecnico:tecnicos ( id, nombre_completo ),
      averia:averias ( codigo, tipo:tipos_averia ( nombre ), cliente:clientes ( nombre_completo ) ),
      atenciones ( diagnostico, solucion, fecha ),
      evidencias ( ruta, fecha )
    `)
    .eq("estado", "Cerrada")
    .order("fecha_cierre", { ascending: false })
    .limit(LIMITE_ORDENES);

  if (typeof tecnico === "string" && UUID.test(tecnico)) consulta = consulta.eq("tecnico_id", tecnico);
  if (typeof orden === "string" && orden.trim()) {
    const codigo = orden.trim().toUpperCase();
    if (!CODIGO.test(codigo)) return { ok: false, error: "Escribe un código de orden válido, por ejemplo OR-000013." };
    consulta = consulta.eq("codigo", codigo);
  }

  const { data, error } = await consulta;
  if (error) {
    console.error("[auditoria] ordenes", error.code, error.message);
    return { ok: false, error: "No se pudieron cargar las órdenes cerradas. Intenta nuevamente.", reintentar: true };
  }

  const ordenes = (data || []).map((o) => ({
    ...o,
    tecnico: unico(o.tecnico),
    averia: unico(o.averia),
    cargo: null,
    atenciones: (o.atenciones || []).slice().sort((a, b) => new Date(a.fecha) - new Date(b.fecha)),
    evidencias: o.evidencias || [],
  }));

  // Cargos fuera de garantía de estas órdenes (consulta aparte: si falla, la auditoría se muestra igual).
  if (ordenes.length) {
    const ids = ordenes.map((o) => o.id);
    const consultarCargos = (columnas) => supabase.from("cargos_fuera_garantia").select(columnas).in("orden_id", ids);
    let { data: cargos, error: errorCargos } = await consultarCargos("orden_id, motivo, importe, anulado_en");
    if (errorCargos) ({ data: cargos, error: errorCargos } = await consultarCargos("orden_id, motivo, importe"));
    if (errorCargos) console.error("[auditoria] cargos", errorCargos.message);
    const porOrden = new Map((cargos || []).map((c) => [c.orden_id, c]));
    for (const o of ordenes) o.cargo = porOrden.get(o.id) || null;
  }

  // Fotos: enlaces temporales (10 minutos) al bucket privado «evidencias».
  const rutas = ordenes.flatMap((o) => o.evidencias.map((e) => e.ruta));
  const urls = new Map();
  if (rutas.length) {
    const { data: firmadas, error: errorFotos } = await supabase.storage.from("evidencias").createSignedUrls(rutas, 600);
    if (errorFotos) console.error("[auditoria] fotos", errorFotos.message);
    for (const f of firmadas || []) if (f.signedUrl) urls.set(f.path, f.signedUrl);
  }
  for (const o of ordenes) o.fotos = o.evidencias.map((e) => ({ ruta: e.ruta, url: urls.get(e.ruta) || null }));

  // Textos repetidos: se comparan con las atenciones recientes de los mismos técnicos.
  const tecnicos = [...new Set(ordenes.map((o) => o.tecnico_id).filter(Boolean))];
  let alertas = new Map();
  if (tecnicos.length) {
    const { data: historial, error: errorHistorial } = await supabase
      .from("atenciones")
      .select("orden_id, tecnico_id, diagnostico, solucion, orden:ordenes ( codigo )")
      .in("tecnico_id", tecnicos)
      .order("fecha", { ascending: false })
      .limit(LIMITE_ATENCIONES);
    if (errorHistorial) console.error("[auditoria] atenciones", errorHistorial.message);
    alertas = textosRepetidos((historial || []).map((a) => ({ ...a, codigo: unico(a.orden)?.codigo })));
  }
  for (const o of ordenes) o.alertas = alertas.get(o.id) || [];

  // Fotos repetidas: la misma imagen (misma huella en el nombre) subida en otra orden.
  let fotos = new Map();
  if (ordenes.length) {
    const { data: historialFotos, error: errorHuellas } = await supabase
      .from("evidencias")
      .select("ruta, orden_id, orden:ordenes ( codigo )")
      .order("fecha", { ascending: false })
      .limit(LIMITE_HISTORICO);
    if (errorHuellas) console.error("[auditoria] huellas", errorHuellas.message);
    fotos = fotosRepetidas((historialFotos || []).map((e) => ({ ...e, codigo: unico(e.orden)?.codigo })));
  }
  for (const o of ordenes) o.fotosRepetidas = fotos.get(o.id) || [];

  return { ok: true, ordenes };
}

// Desempeño por técnico: órdenes cerradas, calificación de los clientes, cargos y alertas.
export async function cargarResumenTecnicos() {
  await requireRol("gerente");
  const supabase = await createClient();

  const [ordenes, cargos, atenciones, evidencias] = await Promise.all([
    supabase.from("ordenes")
      .select("id, codigo, tecnico_id, tecnico:tecnicos ( nombre_completo ), calificaciones ( puntaje )")
      .eq("estado", "Cerrada").not("tecnico_id", "is", null)
      .order("fecha_cierre", { ascending: false }).limit(LIMITE_HISTORICO),
    supabase.from("cargos_fuera_garantia").select("orden_id").limit(LIMITE_HISTORICO),
    supabase.from("atenciones").select("orden_id, tecnico_id, diagnostico, solucion, orden:ordenes ( codigo )")
      .order("fecha", { ascending: false }).limit(LIMITE_HISTORICO),
    supabase.from("evidencias").select("ruta, orden_id, orden:ordenes ( codigo )")
      .order("fecha", { ascending: false }).limit(LIMITE_HISTORICO),
  ]);
  if (ordenes.error) {
    console.error("[auditoria] resumen", ordenes.error.code, ordenes.error.message);
    return { ok: false, tecnicos: [] };
  }

  // Los cargos anulados no cuentan (columna del script 35; si no existe, se cuentan todos).
  let filasCargo = cargos.data || [];
  const conAnulacion = await supabase.from("cargos_fuera_garantia").select("orden_id").is("anulado_en", null).limit(LIMITE_HISTORICO);
  if (!conAnulacion.error) filasCargo = conAnulacion.data || [];
  const conCargo = new Set(filasCargo.map((c) => c.orden_id));
  const textos = textosRepetidos((atenciones.data || []).map((a) => ({ ...a, codigo: unico(a.orden)?.codigo })));
  const fotos = fotosRepetidas((evidencias.data || []).map((e) => ({ ...e, codigo: unico(e.orden)?.codigo })));

  const porTecnico = new Map();
  for (const o of ordenes.data || []) {
    if (!porTecnico.has(o.tecnico_id)) {
      porTecnico.set(o.tecnico_id, {
        id: o.tecnico_id, nombre: unico(o.tecnico)?.nombre_completo || "Técnico",
        cerradas: 0, puntajes: [], cargos: 0, textoRepetido: 0, fotoRepetida: 0,
      });
    }
    const t = porTecnico.get(o.tecnico_id);
    t.cerradas += 1;
    const calificacion = unico(o.calificaciones);
    if (calificacion?.puntaje) t.puntajes.push(calificacion.puntaje);
    if (conCargo.has(o.id)) t.cargos += 1;
    if (textos.has(o.id)) t.textoRepetido += 1;
    if (fotos.has(o.id)) t.fotoRepetida += 1;
  }

  const tecnicos = [...porTecnico.values()]
    .map(({ puntajes, ...t }) => ({
      ...t,
      calificaciones: puntajes.length,
      promedio: puntajes.length ? puntajes.reduce((a, b) => a + b, 0) / puntajes.length : null,
    }))
    .sort((a, b) => (b.textoRepetido + b.fotoRepetida) - (a.textoRepetido + a.fotoRepetida) || b.cerradas - a.cerradas);
  return { ok: true, tecnicos };
}
