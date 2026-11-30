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

  it("CP-10", async () => {
    const cambios = [
      {
        fecha: "2026-03-10T10:00:00.000Z",
        anterior: null,
        nueva: "Trujillo Centro",
        zonaId: 1,
      },
      {
        fecha: "2026-03-11T10:00:00.000Z",
        anterior: "Trujillo Centro",
        nueva: "La Esperanza",
        zonaId: 3,
      },
      {
        fecha: "2026-03-12T10:00:00.000Z",
        anterior: "La Esperanza",
        nueva: "Víctor Larco",
        zonaId: 2,
      },
    ];
    const historial = cambios
      .slice()
      .reverse()
      .map((cambio, indice) => ({
        id: indice + 1,
        fecha: cambio.fecha,
        zona_anterior: cambio.anterior,
        zona_nueva: cambio.nueva,
        tecnico: { nombre_completo: tecnicoSinZonas.nombre },
        autor: { nombre_completo: perfilGerente.nombre_completo },
      }));
    const rpc = vi.fn();
    for (const cambio of cambios) {
      rpc.mockResolvedValueOnce({
        data: {
          nombre_completo: tecnicoSinZonas.nombre,
          cambio: true,
          ordenes_fuera_de_zona: 0,
        },
        error: null,
      });
    }
    const supabase = mockClienteSupabase({
      rpc,
      tablas: {
        zonas: { data: zonasCobertura, error: null },
        tecnicos: {
          data: [
            {
              id: tecnicoSinZonas.id,
              nombre_completo: tecnicoSinZonas.nombre,
              estado: "Activo",
              tecnico_zonas: [{ zona_id: 2 }],
            },
          ],
          error: null,
        },
        historial_zonas: { data: historial, error: null },
      },
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilGerente });
    dependencias.createClient.mockResolvedValue(supabase);

    for (const cambio of cambios) {
      const resultado = await guardarZonas({
        tecnicoId: tecnicoSinZonas.id,
        zonaIds: [cambio.zonaId],
      });
      expect(resultado.ok).toBe(true);
    }

    expect(rpc).toHaveBeenCalledTimes(3);
    expect(rpc).toHaveBeenNthCalledWith(1, "asignar_zonas_tecnico", {
      p_tecnico_id: tecnicoSinZonas.id,
      p_zonas: [1],
    });
    expect(rpc).toHaveBeenNthCalledWith(2, "asignar_zonas_tecnico", {
      p_tecnico_id: tecnicoSinZonas.id,
      p_zonas: [3],
    });
    expect(rpc).toHaveBeenNthCalledWith(3, "asignar_zonas_tecnico", {
      p_tecnico_id: tecnicoSinZonas.id,
      p_zonas: [2],
    });

    const resultadoHistorial = await listarZonasYTecnicos();
    expect(resultadoHistorial.historial).toHaveLength(3);
    expect(
      resultadoHistorial.historial.map((registro) => [
        registro.fecha,
        registro.zona_anterior,
        registro.zona_nueva,
        registro.autor.nombre_completo,
      ])
    ).toEqual(
      historial.map((registro) => [
        registro.fecha,
        registro.zona_anterior,
        registro.zona_nueva,
        perfilGerente.nombre_completo,
      ])
    );
  });
});
