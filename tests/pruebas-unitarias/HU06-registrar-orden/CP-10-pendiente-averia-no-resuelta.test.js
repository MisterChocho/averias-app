import { beforeEach, describe, expect, it, vi } from "vitest";
import { averiaIdOrden } from "./fixtures/orden";

const supabaseMocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  rpc: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: supabaseMocks.createClient,
}));

vi.mock("@/lib/auth", () => ({
  requireRol: supabaseMocks.requireRol,
}));

vi.mock("next/cache", () => ({
  revalidatePath: supabaseMocks.revalidatePath,
}));

import { registrarOrden } from "@/app/agente/ordenes/actions";

describe("HU06 Registrar orden de avería", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.rpc.mockResolvedValue({
      data: "OR-000610",
      error: null,
    });
    supabaseMocks.createClient.mockResolvedValue({ rpc: supabaseMocks.rpc });
  });

  it("CP-10", async () => {
    const resultado = await registrarOrden({
      averiaId: averiaIdOrden,
      direccion: "Av. Los Olivos 123",
      telefono: "912345678",
      estado: "Resuelta",
    });

    expect(resultado.ok).toBe(true);
    expect(supabaseMocks.rpc).toHaveBeenCalledTimes(1);
    expect(supabaseMocks.rpc).toHaveBeenCalledWith(
      "registrar_orden",
      expect.not.objectContaining({ p_estado: expect.anything() })
    );
    expect(supabaseMocks.rpc.mock.calls[0][1]).not.toHaveProperty("estado");
    expect(supabaseMocks.rpc.mock.calls[0][1]).not.toHaveProperty("averia_estado");
  });
});
