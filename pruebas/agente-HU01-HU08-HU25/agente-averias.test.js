// @vitest-environment node
// Agente · Registro de averías (HU de recepción de averías): tipos, duplicadas y registro.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { buscarDuplicada, listarTiposAveria, registrarAveria } from "@/app/agente/averias/actions";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const GENERICO = "No se pudo completar la operación. Intenta nuevamente.";

describe("listarTiposAveria", () => {
  it("devuelve los tipos activos", async () => {
    falso.tabla("tipos_averia", { data: [{ id: 1, nombre: "Fibra", requiere_tecnico: true }], error: null });
    const r = await listarTiposAveria();
    expect(r).toEqual({ ok: true, tipos: [{ id: 1, nombre: "Fibra", requiere_tecnico: true }] });
  });
  it("si falla la consulta permite reintentar", async () => {
    falso.tabla("tipos_averia", { data: null, error: { code: "X", message: "m" } });
    expect(await listarTiposAveria()).toEqual({ ok: false, error: GENERICO, reintentar: true });
  });
});

describe("buscarDuplicada (evita registrar dos veces la misma avería abierta)", () => {
  it("sin cliente o tipo no consulta y dice que no hay duplicada", async () => {
    expect(await buscarDuplicada("", 1)).toEqual({ ok: true, duplicada: false, averia: null });
    expect(falso.llamadasA("averia_abierta_duplicada")).toHaveLength(0);
  });
  it("detecta una duplicada", async () => {
    falso.rpc("averia_abierta_duplicada", { data: [{ codigo: "AV-001" }], error: null });
    const r = await buscarDuplicada("c-1", "2");
    expect(r).toEqual({ ok: true, duplicada: true, averia: { codigo: "AV-001" } });
    expect(falso.llamadasA("averia_abierta_duplicada")[0].args).toEqual({ p_cliente_id: "c-1", p_tipo_id: 2 });
  });
  it("sin duplicadas", async () => {
    falso.rpc("averia_abierta_duplicada", { data: [], error: null });
    expect((await buscarDuplicada("c-1", 2)).duplicada).toBe(false);
  });
  it("error de base de datos", async () => {
    falso.rpc("averia_abierta_duplicada", { data: null, error: { code: "X", message: "m" } });
    expect(await buscarDuplicada("c-1", 2)).toEqual({ ok: false, error: GENERICO });
  });
});

describe("registrarAveria", () => {
  it("exige cliente, tipo y descripción", async () => {
    const r = await registrarAveria({});
    expect(r.ok).toBe(false);
    expect(r.errores).toEqual({
      cliente: "Seleccione un cliente",
      tipo: "El tipo de avería es obligatorio",
      descripcion: "La descripción es obligatoria",
    });
    expect(falso.llamadasA("registrar_averia")).toHaveLength(0);
  });
  it("una descripción de solo espacios no vale", async () => {
    const r = await registrarAveria({ clienteId: "c", tipoId: 1, descripcion: "   " });
    expect(r.errores.descripcion).toBe("La descripción es obligatoria");
  });
  it("registra la avería", async () => {
    falso.rpc("registrar_averia", { data: { codigo: "AV-020" }, error: null });
    const r = await registrarAveria({ clienteId: "c", tipoId: "3", descripcion: "Sin señal" });
    expect(r).toEqual({ ok: true, averia: { codigo: "AV-020" } });
    expect(falso.llamadasA("registrar_averia")[0].args).toMatchObject({ p_tipo_id: 3 });
  });
  it("muestra el mensaje de regla de negocio (P0001)", async () => {
    falso.rpc("registrar_averia", { data: null, error: { code: "P0001", message: "Ya existe una avería abierta" } });
    expect((await registrarAveria({ clienteId: "c", tipoId: 1, descripcion: "x" })).error).toBe("Ya existe una avería abierta");
  });
  it("oculta errores técnicos", async () => {
    falso.rpc("registrar_averia", { data: null, error: { code: "XX000", message: "stack interno" } });
    expect((await registrarAveria({ clienteId: "c", tipoId: 1, descripcion: "x" })).error).toBe(GENERICO);
  });
});
