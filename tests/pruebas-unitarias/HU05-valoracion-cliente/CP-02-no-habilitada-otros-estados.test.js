import { beforeEach, describe, expect, it, vi } from "vitest";
import { averiaIdValoracion } from "./fixtures/valoracion";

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

import { cargarParaValoracion } from "@/app/agente/averias/valoracion/actions";

describe("HU05 Valoración del cliente", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.eq.mockReturnValue({ maybeSingle: supabaseMocks.maybeSingle });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.createClient.mockResolvedValue({
      from: supabaseMocks.from,
      rpc: supabaseMocks.rpc,
    });
  });

  it("CP-02", async () => {
    for (const estado of ["Reportada", "No resuelta"]) {
      supabaseMocks.maybeSingle.mockResolvedValueOnce({
        data: {
          id: averiaIdValoracion,
          codigo: "AV-000501",
          descripcion: "Falla",
          estado,
          tipo: { nombre: "Conectividad" },
          cliente: { nombre_completo: "Cliente de prueba" },
          valoraciones: [],
        },
        error: null,
      });

      const resultado = await cargarParaValoracion(averiaIdValoracion);

      expect(resultado.ok).toBe(false);
      expect(resultado.error).toContain(estado);
    }

    expect(supabaseMocks.rpc).not.toHaveBeenCalled();
  });
});
