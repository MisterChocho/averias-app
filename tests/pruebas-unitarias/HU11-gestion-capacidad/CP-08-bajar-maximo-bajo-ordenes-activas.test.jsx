import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { tecnicoDiana, respuestaDisponibles } from "./fixtures/capacidad";
import { consultaSupabase } from "./helpers/supabase-query-test-utils";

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
  useRouter: () => ({
    push: vi.fn(),
    refresh: dependencias.refresh,
  }),
}));

import { listarCapacidad, guardarCapacidad } from "@/app/gerente/capacidad/actions";
import { listarMisOrdenes } from "@/app/tecnico/mis-ordenes/actions";
import TecnicoDisponibles from "@/app/tecnico/disponibles/page";

describe("HU Gestión de capacidad de técnicos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-08", async () => {
    const perfilId = "99999999-9999-4999-8999-999999999999";
    const ordenesActivas = [
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        codigo: "OR-000801",
        estado: "Asignada",
        tecnico_id: tecnicoDiana.id,
      },
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        codigo: "OR-000802",
        estado: "En atención",
        tecnico_id: tecnicoDiana.id,
      },
    ];
    const consultasTecnicos = [
      {
        data: [
          {
            id: tecnicoDiana.id,
            nombre_completo: tecnicoDiana.nombre,
            estado: "Activo",
            max_ordenes: 3,
          },
        ],
        error: null,
      },
      {
        data: {
          id: tecnicoDiana.id,
          nombre_completo: tecnicoDiana.nombre,
          estado: "Activo",
        },
        error: null,
      },
      {
        data: [
          {
            id: tecnicoDiana.id,
            nombre_completo: tecnicoDiana.nombre,
            estado: "Activo",
            max_ordenes: 1,
          },
        ],
        error: null,
      },
      {
        data: {
          id: tecnicoDiana.id,
          nombre_completo: tecnicoDiana.nombre,
          estado: "Activo",
        },
        error: null,
      },
    ];
    const consultasOrdenes = [
      { data: ordenesActivas.map(({ tecnico_id }) => ({ tecnico_id })), error: null },
      { data: ordenesActivas, error: null },
      { data: ordenesActivas.map(({ tecnico_id }) => ({ tecnico_id })), error: null },
      { data: ordenesActivas, error: null },
    ];
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          nombre_completo: tecnicoDiana.nombre,
          max_ordenes: 1,
          supera_limite: true,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: respuestaDisponibles({
          activas: 2,
          maximo: 1,
          puedeAutoasignarse: false,
          ordenes: [
            {
              id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
              codigo: "OR-000803",
              averia_codigo: "AV-000803",
              tipo: "Eléctrica",
              cliente: "Cliente de prueba",
              zona: "Trujillo Centro",
              direccion_atencion: "Dirección de prueba",
              descripcion: "Descripción de prueba",
            },
          ],
        }),
        error: null,
      });
    const supabase = {
      from: vi.fn((tabla) =>
        consultaSupabase(
          tabla === "tecnicos"
            ? consultasTecnicos.shift()
            : consultasOrdenes.shift()
        )
      ),
      rpc,
    };
    dependencias.requireRol.mockImplementation(async (rol) =>
      rol === "tecnico" ? { user: { id: perfilId } } : undefined
    );
    dependencias.createClient.mockResolvedValue(supabase);

    const cargaAntes = await listarCapacidad();
    const misOrdenesAntes = await listarMisOrdenes();
    expect(cargaAntes.tecnicos[0]).toMatchObject({ limite: 3, activas: 2 });
    expect(misOrdenesAntes.ordenes.map(({ id, estado }) => ({ id, estado }))).toEqual(
      ordenesActivas.map(({ id, estado }) => ({ id, estado }))
    );

    const guardado = await guardarCapacidad({
      tecnicoId: tecnicoDiana.id,
      limite: 1,
    });
    expect(guardado).toMatchObject({
      ok: true,
      limite: 1,
      superaLimite: true,
    });
    expect(rpc).toHaveBeenNthCalledWith(1, "actualizar_limite_tecnico", {
      p_tecnico_id: tecnicoDiana.id,
      p_max: 1,
    });

    const cargaDespues = await listarCapacidad();
    const misOrdenesDespues = await listarMisOrdenes();
    expect(cargaDespues.tecnicos[0]).toMatchObject({ limite: 1, activas: 2 });
    expect(misOrdenesDespues.ordenes.map(({ id, estado }) => ({ id, estado }))).toEqual(
      ordenesActivas.map(({ id, estado }) => ({ id, estado }))
    );

    render(await TecnicoDisponibles());
    expect(screen.getByRole("button", { name: "Tomar orden" })).toBeDisabled();
    expect(rpc).toHaveBeenNthCalledWith(2, "listar_ordenes_disponibles");
    expect(rpc).not.toHaveBeenCalledWith(
      "autoasignar_orden",
      expect.anything()
    );
  });
});
