import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  perfilGerente,
  respuestaOrdenesDisponibles,
  tecnicoTrujillo,
} from "./fixtures/zonas";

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

import { guardarZonas } from "@/app/gerente/zonas/actions";
import { listarOrdenesDisponibles } from "@/app/tecnico/disponibles/actions";

describe("Asignación de zonas de cobertura", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-06", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          nombre_completo: tecnicoTrujillo.nombre,
          cambio: true,
          ordenes_fuera_de_zona: 0,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: respuestaOrdenesDisponibles(),
        error: null,
      });
    dependencias.requireRol.mockResolvedValue({ user: perfilGerente });
    dependencias.createClient.mockResolvedValue({ rpc });

    const guardado = await guardarZonas({
      tecnicoId: tecnicoTrujillo.id,
      zonaIds: [2],
    });
    expect(guardado).toMatchObject({ ok: true, cambio: true });
    expect(rpc).toHaveBeenNthCalledWith(1, "asignar_zonas_tecnico", {
      p_tecnico_id: tecnicoTrujillo.id,
      p_zonas: [2],
    });
    expect(dependencias.revalidatePath).toHaveBeenCalledWith(
      "/tecnico/disponibles"
    );

    const resultado = await listarOrdenesDisponibles();
    expect(rpc).toHaveBeenNthCalledWith(2, "listar_ordenes_disponibles");
    expect(resultado.ok).toBe(true);
    expect(resultado.ordenes).toEqual([]);
  });
});
