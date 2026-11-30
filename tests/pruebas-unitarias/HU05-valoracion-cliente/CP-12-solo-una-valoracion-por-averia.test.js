import { beforeEach, describe, expect, it, vi } from "vitest";
import { averiaIdValoracion } from "./fixtures/valoracion";

const supabaseMocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: supabaseMocks.createClient,
}));

vi.mock("@/lib/auth", () => ({
  requireRol: supabaseMocks.requireRol,
}));

import { registrarValoracion } from "@/app/agente/averias/valoracion/actions";

describe("HU05 Valoración del cliente", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.rpc.mockResolvedValue({
      data: null,
      error: {
        code: "P0001",
        message: "Esta avería ya tiene una valoración registrada.",
      },
    });
    supabaseMocks.createClient.mockResolvedValue({ rpc: supabaseMocks.rpc });
  });

  it("CP-12", async () => {
    const resultado = await registrarValoracion({
      averiaId: averiaIdValoracion,
      puntaje: 4,
      noDesea: false,
      comentario: "Atención clara",
    });

    expect(supabaseMocks.rpc).toHaveBeenCalledWith(
      "registrar_valoracion",
      expect.objectContaining({ p_averia_id: averiaIdValoracion })
    );
    expect(resultado).toEqual({
      ok: false,
      error: "Esta avería ya tiene una valoración registrada.",
    });
  });
});
