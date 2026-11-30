import { beforeEach, describe, expect, it, vi } from "vitest";
import { tecnicoSinZonas } from "./fixtures/zonas";
import { mockClienteSupabase } from "./helpers/supabase-test-utils";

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
import { listarMisOrdenes } from "@/app/tecnico/mis-ordenes/actions";

describe("Asignación de zonas de cobertura", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-07", async () => {
    const ordenesEnCurso = [
      {
        id: "55555555-5555-4555-8555-555555555555",
        codigo: "OR-000201",
        estado: "Asignada",
        tecnico_id: tecnicoSinZonas.id,
      },
      {
        id: "66666666-6666-4666-8666-666666666666",
        codigo: "OR-000202",
        estado: "En atención",
        tecnico_id: tecnicoSinZonas.id,
      },
    ];
    const rpc = vi.fn().mockResolvedValue({
      data: {
        nombre_completo: tecnicoSinZonas.nombre,
        cambio: true,
        ordenes_fuera_de_zona: 2,
      },
      error: null,
    });
    const supabase = mockClienteSupabase({
      rpc,
      tablas: {
        tecnicos: {
          data: {
            id: tecnicoSinZonas.id,
            nombre_completo: tecnicoSinZonas.nombre,
            estado: "Activo",
          },
          error: null,
        },
        ordenes: { data: ordenesEnCurso, error: null },
      },
    });
    dependencias.requireRol.mockImplementation(async (rol) =>
      rol === "tecnico"
        ? { user: { id: "77777777-7777-4777-8777-777777777777" } }
        : undefined
    );
    dependencias.createClient.mockResolvedValue(supabase);

    const guardado = await guardarZonas({
      tecnicoId: tecnicoSinZonas.id,
      zonaIds: [2],
    });
    expect(guardado).toMatchObject({ ok: true, fuera: 2 });

    const resultado = await listarMisOrdenes();
    expect(resultado.ok).toBe(true);
    expect(resultado.ordenes).toEqual(ordenesEnCurso);
    const consultaOrdenes = supabase.from.mock.results[1].value;
    expect(consultaOrdenes.in).toHaveBeenCalledWith("estado", [
      "Asignada",
      "En atención",
    ]);
  });
});
