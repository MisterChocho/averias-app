// @vitest-environment node
// Agente · Guía de diagnóstico guiado de averías.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { cargarGuia, derivarATecnico, finalizarGuia, guardarPaso, iniciarGuia } from "@/app/agente/averias/guia/actions";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const ID = "bb1d25bf-13da-4cb0-ab1f-3c68f0bef5cd";
const GENERICO = "No se pudo completar la operación. Intenta nuevamente.";

describe("identificador de avería inválido", () => {
  it.each([
    ["cargarGuia", () => cargarGuia("abc")],
    ["iniciarGuia", () => iniciarGuia("abc")],
    ["guardarPaso", () => guardarPaso("abc", 1)],
    ["finalizarGuia", () => finalizarGuia("abc", "Resuelta")],
    ["derivarATecnico", () => derivarATecnico("abc")],
  ])("%s rechaza ids que no son UUID", async (_n, fn) => {
    expect((await fn()).error).toBe("La avería no existe.");
    expect(falso.llamadas).toHaveLength(0);
  });
  it("cargarGuia sin id", async () => expect((await cargarGuia("")).error).toBe("No se indicó la avería."));
});

describe("cargarGuia", () => {
  it("devuelve la avería y la guía con sus pasos", async () => {
    falso.rpc("obtener_guia_averia", { data: { averia_id: ID, codigo: "AV-1", estado: "En diagnóstico", tipo: "Fibra", ultimo_paso: 2, hay_guia: true, guia: { titulo: "Sin internet", pasos: [{ n: 1 }, { n: 2 }] } }, error: null });
    falso.tabla("averias", { data: { descripcion: "Sin señal", cliente: { nombre_completo: "Ana" } }, error: null });
    const r = await cargarGuia(ID);
    expect(r.ok).toBe(true);
    expect(r.averia).toMatchObject({ codigo: "AV-1", cliente: "Ana", ultimoPaso: 2 });
    expect(r.guia.pasos).toHaveLength(2);
  });
  it("tipo de avería sin guía", async () => {
    falso.rpc("obtener_guia_averia", { data: { averia_id: ID, hay_guia: false }, error: null });
    falso.tabla("averias", { data: { descripcion: "x", cliente: null }, error: null });
    expect((await cargarGuia(ID)).guia).toBeNull();
  });
  it("error de la base", async () => {
    falso.rpc("obtener_guia_averia", { data: null, error: { code: "XX", message: "x" } });
    expect((await cargarGuia(ID)).error).toBe(GENERICO);
  });
  it("no se encuentra el resumen de la avería", async () => {
    falso.rpc("obtener_guia_averia", { data: { hay_guia: false }, error: null });
    falso.tabla("averias", { data: null, error: null });
    expect((await cargarGuia(ID)).error).toBe(GENERICO);
  });
});

describe("iniciarGuia / guardarPaso / finalizarGuia / derivarATecnico", () => {
  it("inicia el diagnóstico", async () => {
    falso.rpc("iniciar_diagnostico", { data: { estado: "En diagnóstico", ultimo_paso: 0, inicio_diagnostico: "t", hay_guia: true }, error: null });
    expect(await iniciarGuia(ID)).toMatchObject({ ok: true, estado: "En diagnóstico", hayGuia: true });
  });
  it.each([[0], [-1], [1.5], ["x"]])("paso %s no es válido", async (paso) => {
    expect((await guardarPaso(ID, paso)).error).toBe("El paso indicado no es válido.");
  });
  it("guarda el paso", async () => {
    falso.rpc("guardar_paso_diagnostico", { data: 3, error: null });
    expect(await guardarPaso(ID, "3")).toEqual({ ok: true, ultimoPaso: 3 });
  });
  it("solo acepta Resuelta o No resuelta", async () => {
    expect((await finalizarGuia(ID, "Quizás")).error).toBe("Elige «Resuelta» o «No resuelta».");
  });
  it("finalizar como Resuelta habilita la valoración", async () => {
    falso.rpc("finalizar_diagnostico", { data: { estado: "Resuelta", tiempo_diagnostico_seg: 120, habilita_valoracion: true, averia_id: ID }, error: null });
    const r = await finalizarGuia(ID, "Resuelta");
    expect(r).toMatchObject({ ok: true, resultado: "Resuelta", tiempoSeg: 120 });
    expect(r.redirigirA).toContain(ID);
  });
  it("finalizar como No resuelta no redirige", async () => {
    falso.rpc("finalizar_diagnostico", { data: { estado: "No resuelta", habilita_valoracion: false }, error: null });
    expect((await finalizarGuia(ID, "No resuelta")).redirigirA).toBeNull();
  });
  it("derivar a técnico", async () => {
    falso.rpc("derivar_a_tecnico", { data: { estado: "No resuelta" }, error: null });
    expect(await derivarATecnico(ID)).toEqual({ ok: true, estado: "No resuelta" });
  });
  it("errores de regla de negocio se muestran, los demás se ocultan", async () => {
    falso.rpc("derivar_a_tecnico", { data: null, error: { code: "P0001", message: "Ya fue derivada" } });
    expect((await derivarATecnico(ID)).error).toBe("Ya fue derivada");
    falso.rpc("derivar_a_tecnico", { data: null, error: { code: "XX", message: "x" } });
    expect((await derivarATecnico(ID)).error).toBe(GENERICO);
  });
});
