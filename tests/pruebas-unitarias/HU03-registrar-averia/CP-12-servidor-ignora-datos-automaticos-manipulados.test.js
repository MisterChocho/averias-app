import { beforeEach, describe, expect, it, vi } from "vitest";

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

import { registrarAveria } from "@/app/agente/averias/actions";

describe("CP-12: El servidor ignora valores automáticos manipulados enviados desde el cliente.", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.rpc.mockResolvedValue({
      data: { codigo: "AV-000101", estado: "Reportada" },
      error: null,
    });
    supabaseMocks.createClient.mockResolvedValue({
      rpc: supabaseMocks.rpc,
    });
  });

  it("no reenvía al RPC los valores automáticos manipulados por el cliente", async () => {
    const resultado = await registrarAveria({
      clienteId: "cliente-controlado",
      tipoId: "1",
      descripcion: "Falla de prueba",
      codigo: "AV-MANIPULADO",
      fechaRegistro: "1999-01-01T00:00:00.000Z",
      hora: "00:00",
      agenteId: "agente-manipulado",
      estado: "Resuelta",
    });

    expect(supabaseMocks.rpc).toHaveBeenCalledWith("registrar_averia", {
      p_cliente_id: "cliente-controlado",
      p_tipo_id: 1,
      p_descripcion: "Falla de prueba",
    });
    expect(supabaseMocks.rpc.mock.calls[0][1]).not.toHaveProperty("codigo");
    expect(resultado.averia).toEqual({
      codigo: "AV-000101",
      estado: "Reportada",
    });
  });
});
