import { beforeEach, describe, expect, it, vi } from "vitest";
import { tecnicoRaul } from "./fixtures/capacidad";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

vi.mock("next/cache", () => ({
  revalidatePath: dependencias.revalidatePath,
}));

import { guardarCapacidad } from "@/app/gerente/capacidad/actions";

describe("HU Gestión de capacidad de técnicos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-03", async () => {
    const valoresInvalidos = [0, -1, 11, 2.5, "abc"];
    const rpc = vi.fn();
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue({ rpc });

    for (const limite of valoresInvalidos) {
      const resultado = await guardarCapacidad({
        tecnicoId: tecnicoRaul.id,
        limite,
      });
      expect(resultado.ok).toBe(false);
    }

    expect(dependencias.createClient).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
});
