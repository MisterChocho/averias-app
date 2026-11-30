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

describe("CP-13: Los códigos generados son únicos y consecutivos, según el mecanismo implementado.", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.rpc.mockResolvedValue({
      data: {
        id: "averia-generada",
        codigo: "AV-000137",
        estado: "Reportada",
        habilita_guia: true,
        habilita_orden: false,
      },
      error: null,
    });
    supabaseMocks.createClient.mockResolvedValue({
      rpc: supabaseMocks.rpc,
    });
  });

  it("devuelve el código asignado por el RPC sin calcular una secuencia en la acción", async () => {
    const resultado = await registrarAveria({
      clienteId: "cliente-controlado",
      tipoId: "1",
      descripcion: "Falla registrada",
    });

    expect(resultado.averia.codigo).toBe("AV-000137");
    expect(supabaseMocks.rpc).toHaveBeenCalledTimes(1);
    expect(supabaseMocks.rpc).toHaveBeenCalledWith("registrar_averia", {
      p_cliente_id: "cliente-controlado",
      p_tipo_id: 1,
      p_descripcion: "Falla registrada",
    });
  });
});
