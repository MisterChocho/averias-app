// @vitest-environment node
// HU26 · Catálogo de zonas de cobertura: validaciones al crear o editar una zona.
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn(async () => ({ user: { id: "g-1" } })) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => ({ rpc })) }));

import { revalidatePath } from "next/cache";
import { guardarZona } from "@/app/gerente/zonas/catalogo/actions";

beforeEach(() => {
  rpc.mockReset();
  revalidatePath.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("validaciones (no llegan a la base de datos)", () => {
  it.each([
    ["nombre vacío", { nombre: "" }, "Escribe el nombre de la zona."],
    ["solo espacios", { nombre: "    " }, "Escribe el nombre de la zona."],
    ["sin nombre", {}, "Escribe el nombre de la zona."],
    ["más de 60 caracteres", { nombre: "A".repeat(61) }, "El nombre no puede pasar de 60 caracteres."],
    ["zona que no existe (id negativo)", { zonaId: -3, nombre: "Norte" }, "La zona no existe."],
    ["zona que no existe (id texto)", { zonaId: "abc", nombre: "Norte" }, "La zona no existe."],
  ])("rechaza: %s", async (_c, datos, mensaje) => {
    const r = await guardarZona(datos);
    expect(r.ok).toBe(false);
    expect(r.error).toBe(mensaje);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("acepta exactamente 60 caracteres", async () => {
    rpc.mockResolvedValue({ data: { id: 1 }, error: null });
    expect((await guardarZona({ nombre: "A".repeat(60) })).ok).toBe(true);
  });
});

describe("guardado", () => {
  it("crea una zona nueva", async () => {
    rpc.mockResolvedValue({ data: { id: 7, nombre: "Trujillo Norte" }, error: null });
    const r = await guardarZona({ nombre: "  Trujillo Norte " });
    expect(rpc).toHaveBeenCalledWith("guardar_zona", { p_zona_id: null, p_nombre: "Trujillo Norte" });
    expect(r).toMatchObject({ ok: true, mensaje: "Zona creada correctamente." });
    expect(revalidatePath).toHaveBeenCalled(); // las pantallas se refrescan
  });

  it("edita una zona existente", async () => {
    rpc.mockResolvedValue({ data: { id: 7 }, error: null });
    const r = await guardarZona({ zonaId: "7", nombre: "Trujillo Sur" });
    expect(rpc).toHaveBeenCalledWith("guardar_zona", { p_zona_id: 7, p_nombre: "Trujillo Sur" });
    expect(r.mensaje).toBe("Zona actualizada correctamente.");
  });

  it("zona duplicada", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "23505", message: "dup" } });
    expect((await guardarZona({ nombre: "Trujillo Centro" })).error).toBe("Ya existe una zona con ese nombre.");
  });

  it("regla de negocio de la base de datos", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "Zona con órdenes abiertas" } });
    expect((await guardarZona({ nombre: "X" })).error).toBe("Zona con órdenes abiertas");
  });

  it("error desconocido muestra mensaje genérico", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "XX000", message: "interno" } });
    expect((await guardarZona({ nombre: "X" })).error).toBe("No se pudo guardar la zona. Intenta nuevamente.");
  });

  it("si la conexión falla no revienta la pantalla", async () => {
    rpc.mockRejectedValue(new Error("red"));
    expect((await guardarZona({ nombre: "X" })).error).toBe("No se pudo guardar la zona. Intenta nuevamente.");
  });
});
