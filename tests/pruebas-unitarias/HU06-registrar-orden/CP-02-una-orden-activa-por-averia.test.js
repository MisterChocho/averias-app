import { beforeEach, describe, expect, it, vi } from "vitest";
import { averiaIdOrden, filaAveriaOrden } from "./fixtures/orden";

const supabaseMocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: supabaseMocks.createClient,
}));

vi.mock("@/lib/auth", () => ({
  requireRol: supabaseMocks.requireRol,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { obtenerDatosParaOrden, registrarOrden } from "@/app/agente/ordenes/actions";

describe("HU06 Registrar orden de avería", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.eq.mockReturnValue({ maybeSingle: supabaseMocks.maybeSingle });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.rpc.mockResolvedValue({
      data: null,
      error: {
        code: "P0001",
        message: "Esta avería ya tiene una orden activa (OR-000321).",
      },
    });
    supabaseMocks.createClient.mockResolvedValue({
      from: supabaseMocks.from,
      rpc: supabaseMocks.rpc,
    });
  });

  it("CP-02", async () => {
    const estadosActivos = ["Pendiente", "Asignada", "En atención"];

    for (const estado of estadosActivos) {
      supabaseMocks.maybeSingle.mockResolvedValueOnce({
        data: filaAveriaOrden({
          ordenes: [{ codigo: "OR-000321", estado }],
        }),
        error: null,
      });

      const resultado = await obtenerDatosParaOrden(averiaIdOrden);
      expect(resultado.puedeGenerar).toBe(false);
      expect(resultado.motivoBloqueo).toContain("OR-000321");
    }

    const registro = await registrarOrden({
      averiaId: averiaIdOrden,
      direccion: "Av. Los Olivos 123",
      telefono: "912345678",
    });

    expect(registro).toEqual({
      ok: false,
      error: "Esta avería ya tiene una orden activa (OR-000321).",
    });
    expect(supabaseMocks.rpc).toHaveBeenCalledWith(
      "registrar_orden",
      expect.objectContaining({ p_averia_id: averiaIdOrden })
    );
  });
});
