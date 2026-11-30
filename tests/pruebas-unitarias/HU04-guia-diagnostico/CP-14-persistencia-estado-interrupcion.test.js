import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  averiaIdGuia,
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

import { iniciarGuia } from "@/app/agente/averias/guia/actions";

describe("Persistencia de estado ante interrupción.", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.rpc.mockResolvedValue({
      data: {
        averia_id: averiaIdGuia,
        estado: "En diagnóstico",
        ultimo_paso: 3,
        inicio_diagnostico: inicioDiagnosticoControlado,
        hay_guia: true,
      },
      error: null,
    });
    supabaseMocks.createClient.mockResolvedValue({
      rpc: supabaseMocks.rpc,
    });
  });

  it("CP-14", async () => {
    const resultado = await iniciarGuia(averiaIdGuia);

    expect(resultado).toEqual({
      ok: true,
      estado: "En diagnóstico",
      ultimoPaso: 3,
      inicioDiagnostico: inicioDiagnosticoControlado,
      hayGuia: true,
    });
    expect(supabaseMocks.rpc).toHaveBeenCalledWith(
      "iniciar_diagnostico",
      { p_averia_id: averiaIdGuia }
    );
  });
});
