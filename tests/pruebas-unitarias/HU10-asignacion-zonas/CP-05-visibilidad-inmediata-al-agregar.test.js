import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  perfilGerente,
  respuestaOrdenesDisponibles,
  tecnicoSinZonas,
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

  it("CP-05", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          nombre_completo: tecnicoSinZonas.nombre,
          cambio: true,
          ordenes_fuera_de_zona: 0,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: respuestaOrdenesDisponibles([
          {
            id: "44444444-4444-4444-8444-444444444444",
            codigo: "OR-000101",
            zona: "Trujillo Centro",
            direccion_atencion: "Dirección de prueba",
            telefono_contacto: "900000000",
            horario_preferido: "Mañana",
          },
        ]),
        error: null,
      });
    const supabase = { rpc };
    dependencias.requireRol.mockResolvedValue({ user: perfilGerente });
    dependencias.createClient.mockResolvedValue(supabase);

    const guardado = await guardarZonas({
      tecnicoId: tecnicoSinZonas.id,
      zonaIds: [1],
    });
    expect(guardado).toMatchObject({ ok: true, cambio: true, fuera: 0 });
    expect(rpc).toHaveBeenNthCalledWith(1, "asignar_zonas_tecnico", {
      p_tecnico_id: tecnicoSinZonas.id,
      p_zonas: [1],
    });
    expect(dependencias.revalidatePath).toHaveBeenCalledWith(
      "/tecnico/disponibles"
    );

    const resultado = await listarOrdenesDisponibles();
    expect(rpc).toHaveBeenNthCalledWith(2, "listar_ordenes_disponibles");
    expect(resultado.ok).toBe(true);
    expect(resultado.ordenes).toHaveLength(1);
    expect(resultado.ordenes[0]).toMatchObject({
      codigo: "OR-000101",
      zona: "Trujillo Centro",
    });
  });
});
