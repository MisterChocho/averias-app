// @vitest-environment node
// HU27 · Avisos al cliente: el cliente ve el historial de avisos de sus órdenes.
import { beforeEach, describe, expect, it, vi } from "vitest";

let respuesta;
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "c-1" } })) }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => {
    const cadena = { select: () => cadena, order: () => cadena, then: (res) => res(respuesta) };
    return { from: () => cadena };
  }),
}));

import { requireRol } from "@/lib/auth";
import { listarAvisos } from "@/app/cliente/avisos/actions";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("listarAvisos", () => {
  it("solo se permite al rol cliente", async () => {
    respuesta = { data: [], error: null };
    await listarAvisos();
    expect(requireRol).toHaveBeenCalledWith("cliente");
  });

  it("sin avisos devuelve lista vacía", async () => {
    respuesta = { data: null, error: null };
    expect(await listarAvisos()).toEqual({ ok: true, avisos: [] });
  });

  it("entrega cada aviso con el código de su orden", async () => {
    respuesta = {
      data: [{ id: 2, orden_id: "o1", mensaje: "Tu orden fue cerrada", estado_nuevo: "Cerrada", fecha: "2026-11-29T10:00:00Z", orden: { codigo: "OR-000014" } }],
      error: null,
    };
    const r = await listarAvisos();
    expect(r.ok).toBe(true);
    expect(r.avisos[0]).toEqual({
      id: 2, orden_id: "o1", mensaje: "Tu orden fue cerrada", estado_nuevo: "Cerrada",
      fecha: "2026-11-29T10:00:00Z", orden: { codigo: "OR-000014" },
    });
  });

  it("acepta la orden como lista de un elemento", async () => {
    respuesta = { data: [{ id: 1, orden_id: "o1", mensaje: "m", estado_nuevo: "Asignada", fecha: "f", orden: [{ codigo: "OR-1" }] }], error: null };
    expect((await listarAvisos()).avisos[0].orden.codigo).toBe("OR-1");
  });

  it("si la orden no viene, el código queda en null", async () => {
    respuesta = { data: [{ id: 1, orden_id: "o1", mensaje: "m", estado_nuevo: "x", fecha: "f", orden: null }], error: null };
    expect((await listarAvisos()).avisos[0].orden.codigo).toBeNull();
  });

  it("error de consulta -> mensaje claro y opción de reintentar", async () => {
    respuesta = { data: null, error: { code: "42501", message: "denegado" } };
    expect(await listarAvisos()).toEqual({
      ok: false, error: "No se pudieron cargar tus avisos. Intenta nuevamente.", reintentar: true,
    });
  });
});
