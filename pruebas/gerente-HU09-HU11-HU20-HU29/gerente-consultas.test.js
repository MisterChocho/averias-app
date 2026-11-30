// @vitest-environment node
// Gerente · Consultas de indicadores: embudo, tiempos por etapa, digitalización (primer contacto) y filas del reporte.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { afterEach } from "vitest";
import { armarFilasReporte, consultarDigitalizacion, consultarEmbudo, consultarTiempos, fechaLima, MENSAJE_ERROR } from "@/app/gerente/consultas";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T15:00:00Z"));
});
afterEach(() => vi.useRealTimers());

const hora = (h) => new Date(Date.parse("2026-11-01T00:00:00Z") + h * 3600e3).toISOString();

describe("fechaLima", () => {
  it("hoy y días relativos, en hora de Lima", () => {
    expect(fechaLima()).toBe("2026-11-30");
    expect(fechaLima(-7)).toBe("2026-11-23");
    vi.setSystemTime(new Date("2026-12-01T03:00:00Z")); // 22:00 del 30/11 en Lima
    expect(fechaLima()).toBe("2026-11-30");
  });
});

describe("consultarEmbudo (HU20)", () => {
  const cliente = { nombre_completo: "Ana", zonas: { nombre: "Centro" } };
  it("une averías y órdenes en una sola lista por etapa", async () => {
    falso.tabla("averias", { data: [
      { id: 1, codigo: "AV-1", estado: "Reportada", fecha_registro: "f", clientes: cliente, tipos_averia: { nombre: "Fibra" }, ordenes: [] },
      { id: 2, codigo: "AV-2", estado: "Resuelta", fecha_registro: "f", clientes: cliente, tipos_averia: { nombre: "Fibra" }, ordenes: [] },
      { id: 3, codigo: "AV-3", estado: "Resuelta", fecha_registro: "f", clientes: cliente, tipos_averia: { nombre: "Fibra" }, ordenes: [{ id: "o9" }] },
    ], error: null });
    falso.tabla("ordenes", { data: [
      { id: "o1", codigo: "OR-1", estado: "Cerrada", fecha_registro: "f", tecnicos: { nombre_completo: "Luis" }, averias: { clientes: cliente, tipos_averia: { nombre: "Cable" } } },
      { id: "o2", codigo: "OR-2", estado: "Asignada", fecha_registro: "f", tecnicos: null, averias: { clientes: cliente, tipos_averia: { nombre: "Cable" } } },
    ], error: null });
    const r = await consultarEmbudo({});
    expect(r.ok).toBe(true);
    // la avería resuelta que ya tiene orden no se cuenta dos veces
    expect(r.filas.map((f) => f.codigo).sort()).toEqual(["AV-1", "AV-2", "OR-1", "OR-2"]);
    const por = Object.fromEntries(r.filas.map((f) => [f.codigo, f]));
    expect(por["AV-2"]).toMatchObject({ etapa: "Cerrada/Resuelta", abierta: false });
    expect(por["OR-1"]).toMatchObject({ etapa: "Cerrada/Resuelta", abierta: false, tecnico: "Luis", zona: "Centro" });
    expect(por["OR-2"]).toMatchObject({ etapa: "Asignada", abierta: true });
  });
  it("aplica el rango de fechas en hora de Lima y los filtros", async () => {
    falso.tabla("averias", { data: [], error: null });
    falso.tabla("ordenes", { data: [], error: null });
    await consultarEmbudo({ desde: "2026-11-01", hasta: "2026-11-30", zona: 3, tipo: 2 });
    const pasos = falso.llamadasA("averias")[0].pasos;
    expect(pasos).toContainEqual(["gte", ["fecha_registro", "2026-11-01T00:00:00-05:00"]]);
    expect(pasos).toContainEqual(["lte", ["fecha_registro", "2026-11-30T23:59:59.999-05:00"]]);
    expect(pasos).toContainEqual(["eq", ["tipo_averia_id", 2]]);
    expect(pasos).toContainEqual(["eq", ["clientes.zona_id", 3]]);
  });
  it("si falla, mensaje claro", async () => {
    falso.tabla("averias", { data: null, error: { message: "m" } });
    falso.tabla("ordenes", { data: [], error: null });
    expect(await consultarEmbudo({})).toEqual({ ok: false, error: MENSAJE_ERROR });
  });
});

describe("consultarTiempos (HU21)", () => {
  it("calcula el tiempo promedio de cada etapa y el total", async () => {
    falso.tabla("ordenes", { data: [{ id: "o1", fecha_registro: hora(0), fecha_cierre: hora(40) }], error: null });
    falso.tabla("averias", { data: [{ tiempo_diagnostico_seg: 7200 }, { tiempo_diagnostico_seg: 3600 }], error: null });
    falso.tabla("historial_estados", { data: [
      { entidad_id: "o1", estado_nuevo: "Asignada", fecha: hora(10) },
      { entidad_id: "o1", estado_nuevo: "En atención", fecha: hora(30) },
      { entidad_id: "o1", estado_nuevo: "Cerrada", fecha: hora(40) },
    ], error: null });
    const r = await consultarTiempos({});
    expect(r).toMatchObject({ ok: true, cantidad: 1, total: 40, etapas: { Pendiente: 10, Asignada: 20, "En atención": 10 } });
    expect(r.diagnostico).toBeCloseTo(1.5);
  });
  it("promedia varias órdenes", async () => {
    falso.tabla("ordenes", { data: [
      { id: "o1", fecha_registro: hora(0), fecha_cierre: hora(10) },
      { id: "o2", fecha_registro: hora(0), fecha_cierre: hora(30) },
    ], error: null });
    falso.tabla("averias", { data: [], error: null });
    const r = await consultarTiempos({});
    expect(r.total).toBe(20);
    expect(r.totales).toEqual([10, 30]);
    expect(r.diagnostico).toBeNull();
  });
  it("sin órdenes cerradas no hay promedios", async () => {
    falso.tabla("ordenes", { data: [], error: null });
    falso.tabla("averias", { data: [], error: null });
    const r = await consultarTiempos({});
    expect(r).toMatchObject({ ok: true, cantidad: 0, total: null });
  });
  it("filtra por técnico, tipo y zona", async () => {
    falso.tabla("ordenes", { data: [], error: null });
    falso.tabla("averias", { data: [], error: null });
    await consultarTiempos({ tecnico: "t1", tipo: 2, zona: 3 });
    const pasos = falso.llamadasA("ordenes")[0].pasos;
    expect(pasos).toContainEqual(["eq", ["tecnico_id", "t1"]]);
    expect(pasos).toContainEqual(["eq", ["averias.tipo_averia_id", 2]]);
  });
  it("error de consulta", async () => {
    falso.tabla("ordenes", { data: null, error: { message: "m" } });
    falso.tabla("averias", { data: [], error: null });
    expect((await consultarTiempos({})).ok).toBe(false);
  });
});

describe("consultarDigitalizacion (HU22: meta 90% resueltas sin técnico)", () => {
  const base = { fecha_registro: "2026-11-02T15:00:00Z", ordenes: [] };
  const averias = [
    { ...base, id: 1, estado: "Resuelta", canal: "web", tipos_averia: { requiere_tecnico: false } },
    { ...base, id: 2, estado: "Reportada", canal: "web", tipos_averia: { requiere_tecnico: true } },
    { ...base, id: 3, estado: "Reportada", canal: "call_center", tipos_averia: { requiere_tecnico: false } },
    { ...base, id: 4, estado: "Resuelta", canal: "call_center", tipos_averia: { requiere_tecnico: false }, ordenes: [{ id: "o" }] },
    { ...base, id: 5, estado: "Resuelta", canal: "call_center", tipos_averia: { requiere_tecnico: false } },
  ];
  it("separa resueltas en primer contacto, enviadas a campo y en proceso", async () => {
    falso.tabla("averias", { data: averias, error: null });
    const r = await consultarDigitalizacion({ desde: "2026-11-01", hasta: "2026-11-03", g: "diario" });
    expect(r).toMatchObject({ ok: true, sin: 2, deriv: 2, proceso: 1, canal: { web: 1, call_center: 1 } });
    expect(r.pctSin).toBeCloseTo(50);
    expect(r.pctDeriv).toBeCloseTo(50);
  });
  it("arma un punto por día del rango", async () => {
    falso.tabla("averias", { data: averias, error: null });
    const r = await consultarDigitalizacion({ desde: "2026-11-01", hasta: "2026-11-03", g: "diario" });
    expect(r.puntos.map((p) => p.etiqueta)).toEqual(["01/11", "02/11", "03/11"]);
    expect(r.puntos[1]).toMatchObject({ sin: 2, deriv: 2, pct: 50 });
    expect(r.puntos[0].pct).toBeNull();
  });
  it("agrupa por semana y por mes", async () => {
    falso.tabla("averias", { data: averias, error: null });
    expect((await consultarDigitalizacion({ desde: "2026-11-01", hasta: "2026-11-30", g: "semanal" })).puntos.length).toBeGreaterThanOrEqual(4);
    expect((await consultarDigitalizacion({ desde: "2026-09-01", hasta: "2026-11-30", g: "mensual" })).puntos).toHaveLength(3);
  });
  it("sin datos no hay porcentajes", async () => {
    falso.tabla("averias", { data: [], error: null });
    const r = await consultarDigitalizacion({ desde: "2026-11-01", hasta: "2026-11-03", g: "diario" });
    expect(r).toMatchObject({ sin: 0, deriv: 0, pctSin: null, pctDeriv: null });
  });
  it("error de consulta", async () => {
    falso.tabla("averias", { data: null, error: { message: "m" } });
    expect(await consultarDigitalizacion({ desde: "2026-11-01", hasta: "2026-11-03", g: "diario" })).toEqual({ ok: false, error: MENSAJE_ERROR });
  });
});

describe("armarFilasReporte (HU23)", () => {
  const ordenBase = { averias: { tipos_averia: { nombre: "Fibra" }, clientes: { nombre_completo: "Ana", zonas: { nombre: "Centro" } } } };
  it("calcula tiempos de una orden cerrada con su calificación", async () => {
    falso.tabla("ordenes", { data: [{ ...ordenBase, id: "o1", codigo: "OR-1", estado: "Cerrada", fecha_registro: hora(0), fecha_cierre: hora(24), tecnicos: { nombre_completo: "Luis" }, calificaciones: [{ puntaje: 5, comentario: "Genial" }] }], error: null });
    falso.tabla("historial_estados", { data: [], error: null });
    const [fila] = (await armarFilasReporte({})).filas;
    expect(fila).toMatchObject({ codigo: "OR-1", cliente: "Ana", zona: "Centro", tecnico: "Luis", total: 24, puntaje: 5, comentario: "Genial" });
  });
  it("una orden cancelada no muestra tiempos", async () => {
    falso.tabla("ordenes", { data: [{ ...ordenBase, id: "o2", codigo: "OR-2", estado: "Cancelada", fecha_registro: hora(0), tecnicos: null, calificaciones: [] }], error: null });
    falso.tabla("historial_estados", { data: [], error: null });
    const [fila] = (await armarFilasReporte({})).filas;
    expect(fila).toMatchObject({ pendiente: null, asignada: null, atencion: null, total: null, tecnico: "", puntaje: null });
  });
  it("error de consulta", async () => {
    falso.tabla("ordenes", { data: null, error: { message: "m" } });
    expect((await armarFilasReporte({})).ok).toBe(false);
  });
});
