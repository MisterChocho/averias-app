import { render, screen, within } from "@testing-library/react";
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
  refresh: vi.fn(),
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

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: dependencias.refresh }),
}));

import GerenteZonas from "@/app/gerente/zonas/page";
import { guardarZonas } from "@/app/gerente/zonas/actions";

describe("Asignación de zonas de cobertura", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-09", async () => {
    const fecha = "2026-03-11T12:30:00.000Z";
    const historial = [
      {
        id: 2,
        fecha,
        zona_anterior: "Trujillo Centro",
        zona_nueva: "La Esperanza, Trujillo Centro",
        tecnico: { nombre_completo: tecnicoSinZonas.nombre },
        autor: { nombre_completo: perfilGerente.nombre_completo },
      },
    ];
    const rpc = vi.fn().mockResolvedValue({
      data: {
        nombre_completo: tecnicoSinZonas.nombre,
        cambio: true,
        ordenes_fuera_de_zona: 0,
        nueva: "La Esperanza, Trujillo Centro",
      },
      error: null,
    });
    const supabase = mockClienteSupabase({
      rpc,
      tablas: {
        zonas: {
          data: [
            { id: 3, nombre: "La Esperanza", activa: true },
            { id: 1, nombre: "Trujillo Centro", activa: true },
          ],
          error: null,
        },
        tecnicos: {
          data: [
            {
              id: tecnicoSinZonas.id,
              nombre_completo: tecnicoSinZonas.nombre,
              estado: "Activo",
              tecnico_zonas: [{ zona_id: 1 }, { zona_id: 3 }],
            },
          ],
          error: null,
        },
        historial_zonas: { data: historial, error: null },
      },
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilGerente });
    dependencias.createClient.mockResolvedValue(supabase);

    await guardarZonas({
      tecnicoId: tecnicoSinZonas.id,
      zonaIds: [1, 3],
    });
    expect(rpc).toHaveBeenCalledWith("asignar_zonas_tecnico", {
      p_tecnico_id: tecnicoSinZonas.id,
      p_zonas: [1, 3],
    });

    render(await GerenteZonas());
    const fila = screen
      .getByText(perfilGerente.nombre_completo)
      .closest("tr");
    expect(fila).toBeInTheDocument();
    expect(within(fila).getByText("Trujillo Centro")).toBeInTheDocument();
    expect(
      within(fila).getByText("La Esperanza, Trujillo Centro")
    ).toBeInTheDocument();
    expect(within(fila).getByText(tecnicoSinZonas.nombre)).toBeInTheDocument();
    expect(fila.textContent).not.toContain("Invalid Date");
  });
});
