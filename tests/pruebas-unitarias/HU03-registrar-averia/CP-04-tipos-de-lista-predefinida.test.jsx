import { describe, expect, it, vi } from "vitest";
import { listarTiposAveria } from "@/app/agente/averias/actions";
import { tiposAveriaRegistro } from "./fixtures/registro-averia";

const supabaseMocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  order: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: supabaseMocks.createClient,
}));

vi.mock("@/lib/auth", () => ({
  requireRol: supabaseMocks.requireRol,
}));

describe("CP-04: Los tipos de avería provienen de una lista predefinida.", () => {
  it("obtiene los tipos activos del catálogo y los ordena por nombre", async () => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.order.mockResolvedValue({
      data: tiposAveriaRegistro,
      error: null,
    });
    supabaseMocks.eq.mockReturnValue({ order: supabaseMocks.order });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.createClient.mockResolvedValue({ from: supabaseMocks.from });

    const resultado = await listarTiposAveria();

    expect(resultado).toEqual({ ok: true, tipos: tiposAveriaRegistro });
    expect(supabaseMocks.from).toHaveBeenCalledWith("tipos_averia");
    expect(supabaseMocks.select).toHaveBeenCalledWith(
      "id, nombre, requiere_tecnico"
    );
    expect(supabaseMocks.eq).toHaveBeenCalledWith("activo", true);
    expect(supabaseMocks.order).toHaveBeenCalledWith("nombre", {
      ascending: true,
    });
  });
});
