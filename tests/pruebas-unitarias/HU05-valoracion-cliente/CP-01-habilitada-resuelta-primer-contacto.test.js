import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  averiaIdValoracion,
  averiaValoracion,
} from "./fixtures/valoracion";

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
    supabaseMocks.maybeSingle.mockResolvedValue({
      data: {
        ...averiaValoracion,
        estado: "Resuelta",
        tipo: { nombre: averiaValoracion.tipo },
        cliente: { nombre_completo: averiaValoracion.cliente },
        valoraciones: [],
      },
      error: null,
    });
    supabaseMocks.eq.mockReturnValue({ maybeSingle: supabaseMocks.maybeSingle });
    supabaseMocks.select.mockReturnValue({ eq: supabaseMocks.eq });
    supabaseMocks.from.mockReturnValue({ select: supabaseMocks.select });
    supabaseMocks.rpc.mockResolvedValue({ data: true, error: null });
    supabaseMocks.createClient.mockResolvedValue({
      from: supabaseMocks.from,
      rpc: supabaseMocks.rpc,
    });
  });

  it("CP-01", async () => {
    const resultado = await cargarParaValoracion(averiaIdValoracion);

    expect(supabaseMocks.requireRol).toHaveBeenCalledWith("agente");
    expect(supabaseMocks.rpc).toHaveBeenCalledWith("es_primer_contacto", {
      p_averia_id: averiaIdValoracion,
    });
    expect(resultado.ok).toBe(true);
    expect(resultado.averia).toEqual({
      id: averiaIdValoracion,
      codigo: averiaValoracion.codigo,
      descripcion: averiaValoracion.descripcion,
      tipo: averiaValoracion.tipo,
      cliente: averiaValoracion.cliente,
    });
    expect(resultado.existente).toBeNull();
  });
});
