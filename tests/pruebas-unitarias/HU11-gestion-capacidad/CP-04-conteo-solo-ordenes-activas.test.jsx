import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FilaCapacidad from "@/app/gerente/capacidad/FilaCapacidad";
import { listarCapacidad } from "@/app/gerente/capacidad/actions";
import { tecnicoRaul } from "./fixtures/capacidad";
import { consultaSupabase } from "./helpers/supabase-query-test-utils";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

describe("HU Gestión de capacidad de técnicos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-04", async () => {
    const ordenes = [
      { tecnico_id: tecnicoRaul.id, estado: "Asignada" },
      { tecnico_id: tecnicoRaul.id, estado: "En atención" },
      { tecnico_id: tecnicoRaul.id, estado: "Cerrada" },
      { tecnico_id: tecnicoRaul.id, estado: "Cancelada" },
    ];
    const consultaTecnicos = consultaSupabase({
      data: [
        {
          id: tecnicoRaul.id,
          nombre_completo: tecnicoRaul.nombre,
          estado: tecnicoRaul.estado,
          max_ordenes: 2,
        },
      ],
      error: null,
    });
    const consultaOrdenes = consultaSupabase({
      data: ordenes.slice(0, 2),
      error: null,
    });
    const supabase = {
      from: vi.fn((tabla) =>
        tabla === "tecnicos" ? consultaTecnicos : consultaOrdenes
      ),
    };
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue(supabase);

    const resultado = await listarCapacidad();
    expect(resultado.tecnicos[0].activas).toBe(2);
    expect(consultaOrdenes.in).toHaveBeenCalledWith("estado", [
      "Asignada",
      "En atención",
    ]);

    render(
      <table>
        <tbody>
          <FilaCapacidad
            tecnico={resultado.tecnicos[0]}
            minimo={resultado.minimo}
            maximo={resultado.maximo}
          />
        </tbody>
      </table>
    );
    expect(screen.getByText("2 activas")).toBeVisible();
    expect(screen.getByText("En su límite: no puede tomar más órdenes.")).toBeVisible();
    expect(screen.getByLabelText(`Capacidad de ${tecnicoRaul.nombre}`)).toHaveAttribute(
      "data-lleno",
      "true"
    );
  });
});
