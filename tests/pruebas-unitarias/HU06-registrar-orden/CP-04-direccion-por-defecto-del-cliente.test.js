import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  averiaIdOrden,
  clienteOrden,
  filaAveriaOrden,
} from "./fixtures/orden";

const supabaseMocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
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
    supabaseMocks.maybeSingle.mockResolvedValue({
      data: filaAveriaOrden(),
      error: null,
    });
    supabaseMocks.eq.mockReturnValue({ maybeSingle: supabaseMocks.maybeSingle });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.createClient.mockResolvedValue({
      from: supabaseMocks.from,
    });
  });

  it("CP-04", async () => {
    const resultado = await obtenerDatosParaOrden(averiaIdOrden);

    expect(resultado.valoresIniciales.direccion).toBe(clienteOrden.direccion);
    expect(resultado.valoresIniciales.telefono).toBe(clienteOrden.telefono);
    expect(resultado.puedeGenerar).toBe(true);
  });
});
