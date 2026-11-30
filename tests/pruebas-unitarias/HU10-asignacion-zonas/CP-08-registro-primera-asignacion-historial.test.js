import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  perfilGerente,
  tecnicoSinZonas,
  zonasCobertura,
} from "./fixtures/zonas";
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

import {
  guardarZonas,
  listarZonasYTecnicos,
} from "@/app/gerente/zonas/actions";

describe("Asignación de zonas de cobertura", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-08", async () => {
    const fecha = "2026-03-10T12:30:00.000Z";
    const historial = [
      {
        id: 1,
        fecha,
        zona_anterior: null,
        zona_nueva: zonasCobertura[0].nombre,
        tecnico: { nombre_completo: tecnicoSinZonas.nombre },
        autor: { nombre_completo: perfilGerente.nombre_completo },
      },
    ];
    const rpc = vi.fn().mockResolvedValue({
      data: {
        nombre_completo: tecnicoSinZonas.nombre,
        cambio: true,
        ordenes_fuera_de_zona: 0,
      },
      error: null,
    });
    const supabase = mockClienteSupabase({
      rpc,
      tablas: {
        zonas: { data: [zonasCobertura[0]], error: null },
        tecnicos: {
          data: [
            {
              id: tecnicoSinZonas.id,
              nombre_completo: tecnicoSinZonas.nombre,
              estado: "Activo",
              tecnico_zonas: [{ zona_id: 1 }],
            },
          ],
          error: null,
        },
        historial_zonas: { data: historial, error: null },
      },
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilGerente });
    dependencias.createClient.mockResolvedValue(supabase);

    const guardado = await guardarZonas({
      tecnicoId: tecnicoSinZonas.id,
      zonaIds: [1],
    });
    expect(guardado.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("asignar_zonas_tecnico", {
      p_tecnico_id: tecnicoSinZonas.id,
      p_zonas: [1],
    });

    const resultado = await listarZonasYTecnicos();
    expect(resultado.ok).toBe(true);
    expect(resultado.historial[0]).toMatchObject({
      fecha,
      zona_anterior: null,
      zona_nueva: zonasCobertura[0].nombre,
      tecnico: { nombre_completo: tecnicoSinZonas.nombre },
      autor: { nombre_completo: perfilGerente.nombre_completo },
    });
  });
});
