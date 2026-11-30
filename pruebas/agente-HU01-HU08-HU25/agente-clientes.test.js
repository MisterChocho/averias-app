// @vitest-environment node
// Agente · Consulta de clientes (lista y búsqueda con historial de averías).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { falso } from "../ayudas/supabaseFalso.js";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "u-1" } })) }));
vi.mock("@/lib/supabase/server", async () => {
  const m = await import("../ayudas/supabaseFalso.js");
  return { createClient: async () => m.clienteFalso };
});

import { buscarCliente, listarClientes } from "@/app/agente/clientes/actions";

beforeEach(() => {
  falso.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("listarClientes", () => {
  it("lista los clientes", async () => {
    falso.tabla("clientes", { data: [{ id: 1, nombre_completo: "Ana" }], error: null });
    expect(await listarClientes()).toEqual({ ok: true, clientes: [{ id: 1, nombre_completo: "Ana" }], vacio: false });
  });
  it("sin clientes muestra el mensaje de vacío", async () => {
    falso.tabla("clientes", { data: [], error: null });
    expect(await listarClientes()).toEqual({ ok: true, clientes: [], vacio: true, mensaje: "No hay clientes registrados" });
  });
  it("error de consulta", async () => {
    falso.tabla("clientes", { data: null, error: { code: "X", message: "m" } });
    const r = await listarClientes();
    expect(r).toMatchObject({ ok: false, reintentar: true });
  });
});

describe("buscarCliente", () => {
  it.each([[""], ["   "], [undefined]])("término vacío (%s)", async (t) => {
    expect(await buscarCliente(t)).toEqual({ ok: false, error: "Debe ingresar un término de búsqueda." });
  });
  it("cliente no encontrado", async () => {
    falso.tabla("clientes", { data: [], error: null });
    expect(await buscarCliente("zzz")).toEqual({ ok: true, cliente: null, vacio: true, mensaje: "Cliente no encontrado" });
  });
  it("cliente con su historial de averías", async () => {
    falso.tabla("clientes", { data: [{ id: "c1", nombre_completo: "Ana" }], error: null });
    falso.tabla("averias", {
      data: [
        { id: "a1", codigo: "AV-1", fecha_registro: "2026-11-01", estado: "Cerrada", tipos_averia: { nombre: "Fibra" } },
        { id: "a2", codigo: "AV-2", fecha_registro: "2026-11-10", estado: "Reportada", tipos_averia: null },
      ],
      error: null,
    });
    const r = await buscarCliente(" Ana ");
    expect(r.ok).toBe(true);
    expect(r.cliente.averias).toEqual([
      { id: "a1", codigo: "AV-1", fecha: "2026-11-01", tipo: "Fibra", estado: "Cerrada" },
      { id: "a2", codigo: "AV-2", fecha: "2026-11-10", tipo: "No especificado", estado: "Reportada" },
    ]);
  });
  it("error al buscar al cliente", async () => {
    falso.tabla("clientes", { data: null, error: { code: "X", message: "m" } });
    expect((await buscarCliente("a")).error).toBe("Error al consultar el cliente en la base de datos.");
  });
  it("error al cargar el historial", async () => {
    falso.tabla("clientes", { data: [{ id: "c1" }], error: null });
    falso.tabla("averias", { data: null, error: { code: "X", message: "m" } });
    expect((await buscarCliente("a")).error).toBe("No se pudo cargar el historial de averías.");
  });
});
