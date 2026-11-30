import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  averiaIdValoracion,
  fechaValoracionControlada,
} from "./fixtures/valoracion";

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
      data: {
        codigo: "AV-000501",
        puntaje: 4,
        no_desea: false,
        comentario: "Atención clara",
        fecha: fechaValoracionControlada,
        agente_id: "33333333-3333-4333-8333-333333333333",
      },
      error: null,
    });
    supabaseMocks.createClient.mockResolvedValue({ rpc: supabaseMocks.rpc });
  });

  it("CP-14", async () => {
    const resultado = await registrarValoracion({
      averiaId: averiaIdValoracion,
      puntaje: 4,
      noDesea: false,
      comentario: "Atención clara",
    });

    expect(supabaseMocks.rpc).toHaveBeenCalledWith("registrar_valoracion", {
      p_averia_id: averiaIdValoracion,
      p_puntaje: 4,
      p_no_desea: false,
      p_comentario: "Atención clara",
    });
    expect(resultado.ok).toBe(true);
    expect(resultado.valoracion.fecha).toBe(fechaValoracionControlada);
    expect(resultado.valoracion).not.toHaveProperty("agente_id");
  });
});
