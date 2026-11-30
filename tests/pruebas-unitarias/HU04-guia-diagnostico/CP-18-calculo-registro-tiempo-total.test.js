import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  averiaIdGuia,
  finDiagnosticoControlado,
  inicioDiagnosticoControlado,
} from "./fixtures/guia-diagnostico";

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

import { finalizarGuia } from "@/app/agente/averias/guia/actions";

describe("Cálculo y registro de tiempo total.", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.rpc.mockResolvedValue({
      data: {
        averia_id: averiaIdGuia,
        estado: "Resuelta",
        inicio_diagnostico: inicioDiagnosticoControlado,
        fin_diagnostico: finDiagnosticoControlado,
        tiempo_diagnostico_seg: 150,
        habilita_valoracion: true,
      },
      error: null,
    });
    supabaseMocks.createClient.mockResolvedValue({
      rpc: supabaseMocks.rpc,
    });
  });

  it("CP-18", async () => {
    const resultado = await finalizarGuia(averiaIdGuia, "Resuelta");

    expect(resultado).toEqual({
      ok: true,
      resultado: "Resuelta",
      tiempoSeg: 150,
      redirigirA: `/agente/averias/valoracion?averia=${averiaIdGuia}`,
    });
    expect(supabaseMocks.rpc).toHaveBeenCalledWith(
      "finalizar_diagnostico",
      {
        p_averia_id: averiaIdGuia,
        p_resultado: "Resuelta",
      }
    );
  });
});
