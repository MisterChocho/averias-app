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

import { obtenerDatosParaOrden } from "@/app/agente/ordenes/actions";

describe("HU06 Registrar orden de avería", () => {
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

  it("CP-01", async () => {
    supabaseMocks.maybeSingle
      .mockResolvedValueOnce({
        data: filaAveriaOrden({ estado: "No resuelta" }),
        error: null,
      })
      .mockResolvedValueOnce({
        data: filaAveriaOrden({ estado: "Resuelta" }),
        error: null,
      });

    const habilitada = await obtenerDatosParaOrden(averiaIdOrden);
    const bloqueada = await obtenerDatosParaOrden(averiaIdOrden);

    expect(habilitada.ok).toBe(true);
    expect(habilitada.puedeGenerar).toBe(true);
    expect(bloqueada.ok).toBe(true);
    expect(bloqueada.puedeGenerar).toBe(false);
    expect(bloqueada.motivoBloqueo).toContain('"Resuelta"');
  });
});
