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
  });

  it("CP-06", async () => {
    for (const puntaje of [0, 6]) {
      const resultado = await registrarValoracion({
        averiaId: averiaIdValoracion,
        puntaje,
        noDesea: false,
        comentario: "Comentario de prueba",
      });

      expect(resultado.ok).toBe(false);
      expect(resultado.errores.puntaje).toBe(
        "Elige un puntaje del 1 al 5 o «El cliente no desea valorar»."
      );
    }

    expect(supabaseMocks.createClient).not.toHaveBeenCalled();
    expect(supabaseMocks.rpc).not.toHaveBeenCalled();
  });
});
