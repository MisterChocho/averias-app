// Consultas compartidas de los módulos del gerente (HU20, HU21, HU22, HU23).
// Las páginas están protegidas por el layout (rol gerente) y los datos por RLS,
// por eso aquí no se repite la verificación de rol: una consulta menos = pantalla más rápida.
import { createClient } from "@/lib/supabase/server";

const LIMA = "-05:00";
export const MENSAJE_ERROR = "No se pudieron cargar los datos. Intenta nuevamente.";

export const valorFecha = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(f ?? "") ? f : null);
export const valorEntero = (v) => (/^\d+$/.test(v ?? "") ? Number(v) : null);
export const valorUuid = (v) => (/^[0-9a-f-]{36}$/i.test(v ?? "") ? v : null);
export const uno = (v) => (Array.isArray(v) ? v[0] : v) ?? null;

// Fecha de hoy en Lima (YYYY-MM-DD), con desfase en días.
export function fechaLima(dias = 0) {
  return new Date(Date.now() - 5 * 3600e3 + dias * 864e5).toISOString().slice(0, 10);
}

function limites(desde, hasta) {
  return {
    ini: desde ? `${desde}T00:00:00${LIMA}` : null,
    fin: hasta ? `${hasta}T23:59:59.999${LIMA}` : null,
  };
}

function entre(consulta, campo, desde, hasta) {
  const { ini, fin } = limites(desde, hasta);
  if (ini) consulta = consulta.gte(campo, ini);
  if (fin) consulta = consulta.lte(campo, fin);
  return consulta;
}

// Opciones de los filtros (zonas, tipos de avería y técnicos).
export async function cargarOpciones() {
  const supabase = await createClient();
  const [z, t, tec] = await Promise.all([
    supabase.from("zonas").select("id, nombre").order("nombre"),
    supabase.from("tipos_averia").select("id, nombre").order("nombre"),
    supabase.from("tecnicos").select("id, nombre_completo").order("nombre_completo"),
  ]);
  return {
    zonas: (z.data || []).map((x) => ({ valor: String(x.id), texto: x.nombre })),
    tipos: (t.data || []).map((x) => ({ valor: String(x.id), texto: x.nombre })),
    tecnicos: (tec.data || []).map((x) => ({ valor: x.id, texto: x.nombre_completo })),
  };
}

// ---------- HU20 · Embudo de atención ----------
export const ETAPAS = ["Reportada", "En diagnóstico", "Pendiente", "Asignada", "En atención", "Cerrada/Resuelta"];

// Las reglas de conteo (etapa de cada avería, órdenes canceladas, orden más reciente, filtros y zona horaria)
// las aplica la función SQL public.embudo_atencion (supabase/15_funciones_embudo.sql): una fila por avería.
const TAMANO_PAGINA = 1000;

export async function consultarEmbudo({ desde, hasta, zona, tipo }) {
  const supabase = await createClient();
  const parametros = {
    p_desde: desde ?? null,
    p_hasta: hasta ?? null,
    p_zona_id: zona ?? null,
    p_tipo_id: tipo ?? null,
  };

  // Se pide por páginas para que el total no quede recortado cuando hay más de 1000 registros.
  const registros = [];
  for (let inicio = 0; ; inicio += TAMANO_PAGINA) {
    const { data, error } = await supabase
      .rpc("embudo_atencion", parametros)
      .range(inicio, inicio + TAMANO_PAGINA - 1);
    if (error) {
      console.error("[embudo]", error.code, error.message);
      return { ok: false, error: error.code === "P0001" ? error.message : MENSAJE_ERROR };
    }
    registros.push(...(data ?? []));
    if ((data ?? []).length < TAMANO_PAGINA) break;
  }

  const filas = registros.map((x) => ({
    id: x.averia_id,
    etapa: x.etapa,
    origen: x.orden_codigo ? "Orden" : "Avería",
    averia: x.averia_codigo,
    orden: x.orden_codigo,
    cliente: x.cliente,
    zona: x.zona,
    tipo: x.tipo,
    tecnico: x.tecnico,
    estado: x.etapa,
    fecha: x.fecha_registro,
    abierta: x.etapa !== "Cerrada/Resuelta",
  }));
  return { ok: true, filas };
}

// ---------- Tiempos por etapa (HU21 y HU23) ----------
const horasEntre = (a, b) => (a && b ? Math.max(0, (new Date(b) - new Date(a)) / 36e5) : null);

async function historialDe(supabase, ids) {
  const lotes = [];
  for (let i = 0; i < ids.length; i += 100) lotes.push(ids.slice(i, i + 100));
  const respuestas = await Promise.all(
    lotes.map((lote) =>
      supabase
        .from("historial_estados")
        .select("entidad_id, estado_nuevo, fecha")
        .eq("entidad", "orden")
        .in("entidad_id", lote)
        .order("fecha", { ascending: true })
    )
  );
  const porOrden = new Map();
  for (const r of respuestas) {
    for (const e of r.data || []) {
      if (!porOrden.has(e.entidad_id)) porOrden.set(e.entidad_id, []);
      porOrden.get(e.entidad_id).push(e);
    }
  }
  return porOrden;
}

function tiemposDe(orden, eventos = []) {
  const llegada = {};
  for (const e of eventos) if (!(e.estado_nuevo in llegada)) llegada[e.estado_nuevo] = e.fecha;
  const asignada = llegada["Asignada"];
  const atencion = llegada["En atención"];
  const cierre = orden.fecha_cierre || llegada["Cerrada"];
  return {
    pendiente: horasEntre(orden.fecha_registro, asignada ?? atencion ?? cierre),
    asignada: asignada ? horasEntre(asignada, atencion ?? cierre) : null,
    atencion: atencion ? horasEntre(atencion, cierre) : null,
    total: horasEntre(orden.fecha_registro, cierre),
  };
}

const promedio = (valores) => {
  const v = valores.filter((x) => x !== null && x !== undefined);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
};

// ---------- HU21 · Tiempo de solución ----------
export async function consultarTiempos({ desde, hasta, zona, tipo, tecnico }) {
  const supabase = await createClient();

  let ordenes = supabase
    .from("ordenes")
    .select(
      "id, codigo, fecha_registro, fecha_cierre, tecnico_id, averias!inner(tipo_averia_id, clientes!inner(zona_id))"
    )
    .eq("estado", "Cerrada")
    .not("fecha_cierre", "is", null)
    .order("fecha_cierre", { ascending: false })
    .limit(1000);
  let diagnosticos = supabase
    .from("averias")
    .select("tiempo_diagnostico_seg, clientes!inner(zona_id)")
    .not("tiempo_diagnostico_seg", "is", null)
    .limit(1000);

  ordenes = entre(ordenes, "fecha_cierre", desde, hasta);
  diagnosticos = entre(diagnosticos, "fecha_registro", desde, hasta);
  if (tecnico) ordenes = ordenes.eq("tecnico_id", tecnico);
  if (tipo) {
    ordenes = ordenes.eq("averias.tipo_averia_id", tipo);
    diagnosticos = diagnosticos.eq("tipo_averia_id", tipo);
  }
  if (zona) {
    ordenes = ordenes.eq("averias.clientes.zona_id", zona);
    diagnosticos = diagnosticos.eq("clientes.zona_id", zona);
  }

  const [o, d] = await Promise.all([ordenes, diagnosticos]);
  if (o.error || d.error) {
    console.error("[tiempos]", o.error?.message, d.error?.message);
    return { ok: false, error: MENSAJE_ERROR };
  }

  const historial = await historialDe(supabase, o.data.map((x) => x.id));
  const filas = o.data.map((x) => tiemposDe(x, historial.get(x.id)));

  return {
    ok: true,
    cantidad: filas.length,
    total: promedio(filas.map((f) => f.total)),
    etapas: {
      Pendiente: promedio(filas.map((f) => f.pendiente)),
      Asignada: promedio(filas.map((f) => f.asignada)),
      "En atención": promedio(filas.map((f) => f.atencion)),
    },
    diagnostico: promedio(d.data.map((x) => x.tiempo_diagnostico_seg / 3600)),
    totales: filas.map((f) => f.total).filter((x) => x !== null),
  };
}

// ---------- HU22 · Efectividad de la digitalización ----------
function claveBucket(fechaIso, g) {
  const dia = new Date(new Date(fechaIso).getTime() - 5 * 3600e3).toISOString().slice(0, 10);
  if (g === "mensual") return dia.slice(0, 7);
  if (g === "semanal") {
    const d = new Date(`${dia}T00:00:00Z`);
    const lunes = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - lunes);
    return d.toISOString().slice(0, 10);
  }
  return dia;
}

function etiquetaBucket(clave, g) {
  if (g === "mensual") {
    const [a, m] = clave.split("-");
    return new Date(Date.UTC(Number(a), Number(m) - 1, 1)).toLocaleDateString("es-PE", { month: "short", year: "2-digit", timeZone: "UTC" });
  }
  const [, m, d] = clave.split("-");
  return `${d}/${m}`;
}

function bucketsEntre(desde, hasta, g) {
  const claves = [];
  const fin = claveBucket(`${hasta}T12:00:00${LIMA}`, g);
  let actual = claveBucket(`${desde}T12:00:00${LIMA}`, g);
  let seguridad = 0;
  while (actual <= fin && seguridad++ < 400) {
    claves.push(actual);
    const d = new Date(`${actual.length === 7 ? `${actual}-01` : actual}T00:00:00Z`);
    if (g === "mensual") d.setUTCMonth(d.getUTCMonth() + 1);
    else d.setUTCDate(d.getUTCDate() + (g === "semanal" ? 7 : 1));
    actual = g === "mensual" ? d.toISOString().slice(0, 7) : d.toISOString().slice(0, 10);
  }
  return claves;
}

export async function consultarDigitalizacion({ desde, hasta, g }) {
  const supabase = await createClient();
  let consulta = supabase
    .from("averias")
    .select("id, estado, canal, fecha_registro, tipos_averia(requiere_tecnico), ordenes(id)")
    .order("fecha_registro", { ascending: true })
    .limit(1000);
  consulta = entre(consulta, "fecha_registro", desde, hasta);

  const { data, error } = await consulta;
  if (error) {
    console.error("[digitalizacion]", error.message);
    return { ok: false, error: MENSAJE_ERROR };
  }

  const claves = bucketsEntre(desde, hasta, g);
  const buckets = new Map(claves.map((c) => [c, { sin: 0, deriv: 0 }]));
  const r = { sin: 0, deriv: 0, proceso: 0, canal: { call_center: 0, web: 0 } };

  for (const a of data) {
    // Solo cuentan las averías ya resueltas: sin orden = sin técnico; con orden = derivada a campo.
    if (a.estado !== "Resuelta") {
      r.proceso++;
      continue;
    }
    const derivada = (a.ordenes || []).length > 0;
    if (derivada) r.deriv++;
    else {
      r.sin++;
      r.canal[a.canal] = (r.canal[a.canal] || 0) + 1;
    }
    const b = buckets.get(claveBucket(a.fecha_registro, g));
    if (b) derivada ? b.deriv++ : b.sin++;
  }

  const total = r.sin + r.deriv;
  return {
    ok: true,
    sin: r.sin,
    deriv: r.deriv,
    proceso: r.proceso,
    canal: r.canal,
    pctSin: total ? (r.sin / total) * 100 : null,
    pctDeriv: total ? (r.deriv / total) * 100 : null,
    puntos: claves.map((c) => {
      const b = buckets.get(c);
      const t = b.sin + b.deriv;
      return { etiqueta: etiquetaBucket(c, g), pct: t ? (b.sin / t) * 100 : null, sin: b.sin, deriv: b.deriv };
    }),
  };
}

// Detalle de las averías resueltas: cliente, problema y quién la atendió.
// grupo "sin" = resueltas sin técnico (guía telefónica o autoatención web); "campo" = derivadas a técnico.
export async function detalleDigitalizacion({ desde, hasta, grupo }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("detalle_digitalizacion", {
    p_desde: desde,
    p_hasta: hasta,
    p_grupo: grupo,
  });
  if (error) {
    console.error("[digitalizacion] detalle", error.code, error.message);
    return { ok: false, error: "No se pudo cargar el detalle. Intenta nuevamente." };
  }
  return { ok: true, filas: data || [] };
}

// ---------- HU23 · Reporte de averías ----------
export async function armarFilasReporte({ desde, hasta }) {
  const supabase = await createClient();
  let consulta = supabase
    .from("ordenes")
    .select(
      "id, codigo, estado, fecha_registro, fecha_cierre, tecnicos(nombre_completo), calificaciones(puntaje, comentario), averias!inner(tipos_averia(nombre), clientes!inner(nombre_completo, zonas(nombre)))"
    )
    .order("fecha_registro", { ascending: false })
    .limit(2000);
  consulta = entre(consulta, "fecha_registro", desde, hasta);

  const { data, error } = await consulta;
  if (error) {
    console.error("[reporte]", error.message);
    return { ok: false, error: MENSAJE_ERROR };
  }

  const historial = await historialDe(supabase, data.map((x) => x.id));
  const filas = data.map((x) => {
    const av = uno(x.averias);
    const c = uno(av?.clientes);
    const cal = uno(x.calificaciones);
    const t = tiemposDe(x, historial.get(x.id));
    return {
      codigo: x.codigo,
      cliente: c?.nombre_completo ?? "",
      tipo: uno(av?.tipos_averia)?.nombre ?? "",
      zona: uno(c?.zonas)?.nombre ?? "",
      tecnico: uno(x.tecnicos)?.nombre_completo ?? "",
      fecha: x.fecha_registro,
      pendiente: x.estado === "Cancelada" ? null : t.pendiente,
      asignada: x.estado === "Cancelada" ? null : t.asignada,
      atencion: x.estado === "Cancelada" ? null : t.atencion,
      total: x.estado === "Cerrada" ? t.total : null,
      estado: x.estado,
      puntaje: cal?.puntaje ?? null,
      comentario: cal?.comentario ?? "",
    };
  });
  return { ok: true, filas };
}