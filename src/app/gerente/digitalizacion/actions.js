"use server";

import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const OBJETIVO = 90; // objetivo de digitalización (% de averías resueltas sin técnico)
const PERIODOS = ["dia", "semana", "mes"];
const DIAS_POR_DEFECTO = 30;
const ERROR_CARGA = "No se pudo cargar la digitalización. Intenta nuevamente.";

function vacio(valor) {
  return valor === undefined || valor === null || String(valor).trim() === "";
}

// "AAAA-MM-DD" que sea una fecha real; null si no hay valor y undefined si es inválida
function fechaIso(valor) {
  if (vacio(valor)) return null;
  const texto = String(valor).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return undefined;
  const d = new Date(`${texto}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== texto ? undefined : texto;
}

// Hoy en hora de Lima como "AAAA-MM-DD"
function hoyLima() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
}

function restarDias(fecha, dias) {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

// Porcentajes con un decimal que suman 100 (0 y 0 si no hay averías definidas)
function porcentajes(sinTecnico, enCampo) {
  const total = sinTecnico + enCampo;
  if (total === 0) return { pctSinTecnico: 0, pctEnCampo: 0 };
  const pctSinTecnico = Math.round((sinTecnico / total) * 1000) / 10;
  const pctEnCampo = Math.round((100 - pctSinTecnico) * 10) / 10;
  return { pctSinTecnico, pctEnCampo };
}

// Porcentaje de averías sin técnico y en campo, con su tendencia por día, semana o mes
export async function cargarDigitalizacion({ desde, hasta, periodo } = {}) {
  await requireRol("gerente");

  const periodoElegido = vacio(periodo) ? "dia" : String(periodo).trim();
  if (!PERIODOS.includes(periodoElegido)) return { ok: false, error: "Elige día, semana o mes." };

  let fDesde = fechaIso(desde);
  let fHasta = fechaIso(hasta);
  if (fDesde === undefined || fHasta === undefined) {
    return { ok: false, error: "La fecha indicada no es válida." };
  }

  // Por defecto, los últimos 30 días (hoy incluido)
  if (!fHasta) fHasta = hoyLima();
  if (!fDesde) fDesde = restarDias(fHasta, DIAS_POR_DEFECTO - 1);

  // Las fechas invertidas se rechazan sin consultar la base de datos
  if (fDesde > fHasta) {
    return { ok: false, error: "La fecha inicial no puede ser posterior a la final." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("efectividad_digital", {
    p_desde: fDesde,
    p_hasta: fHasta,
    p_periodo: periodoElegido,
  });

  if (error) {
    console.error("[digitalizacion] cargar", error.code, error.message);
    // Los mensajes de las reglas de la base de datos (P0001) se muestran tal cual
    return error.code === "P0001"
      ? { ok: false, error: error.message }
      : { ok: false, error: ERROR_CARGA, reintentar: true };
  }

  const serie = (data || [])
    .map((f) => {
      const sinTecnico = Number(f.sin_tecnico) || 0;
      const enCampo = Number(f.en_campo) || 0;
      const p = porcentajes(sinTecnico, enCampo);
      return {
        periodo: f.periodo,
        sin_tecnico: sinTecnico,
        en_campo: enCampo,
        pct_sin_tecnico: p.pctSinTecnico,
        pct_en_campo: p.pctEnCampo,
      };
    })
    .sort((a, b) => String(a.periodo).localeCompare(String(b.periodo)));

  const sinTecnico = serie.reduce((suma, f) => suma + f.sin_tecnico, 0);
  const enCampo = serie.reduce((suma, f) => suma + f.en_campo, 0);
  const p = porcentajes(sinTecnico, enCampo);

  return {
    ok: true,
    rango: { desde: fDesde, hasta: fHasta, periodo: periodoElegido },
    resumen: {
      sin_tecnico: sinTecnico,
      en_campo: enCampo,
      pct_sin_tecnico: p.pctSinTecnico,
      pct_en_campo: p.pctEnCampo,
      objetivo: OBJETIVO,
      alcanzado: sinTecnico + enCampo > 0 && p.pctSinTecnico >= OBJETIVO,
    },
    serie,
  };
}