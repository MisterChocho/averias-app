import { beforeEach, describe, expect, it, vi } from "vitest";
import { averiaIdGuia } from "./fixtures/guia-diagnostico";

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

describe("Validación de selección de resultado final.", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
  });

  it("CP-09", async () => {
    const resultado = await finalizarGuia(averiaIdGuia, "Pendiente");

    expect(resultado).toEqual({
      ok: false,
      error: "Elige «Resuelta» o «No resuelta».",
    });
    expect(supabaseMocks.createClient).not.toHaveBeenCalled();
    expect(supabaseMocks.rpc).not.toHaveBeenCalled();
  });
});
