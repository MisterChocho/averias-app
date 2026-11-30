import { beforeEach, describe, expect, it, vi } from "vitest";
import { tecnicoRaul } from "./fixtures/capacidad";
import { consultaSupabase } from "./helpers/supabase-query-test-utils";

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

import { cancelarOrden } from "@/app/agente/ordenes/actions";
import { listarCapacidad } from "@/app/gerente/capacidad/actions";

describe("HU Gestión de capacidad de técnicos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-09", async () => {
    const ordenId = "77777777-7777-4777-8777-777777777777";
    const consultasTecnicos = [
      consultaSupabase({
        data: [
          {
            id: tecnicoRaul.id,
            nombre_completo: tecnicoRaul.nombre,
            estado: tecnicoRaul.estado,
            max_ordenes: tecnicoRaul.limite,
          },
        ],
        error: null,
      }),
      consultaSupabase({
        data: [
          {
            id: tecnicoRaul.id,
            nombre_completo: tecnicoRaul.nombre,
            estado: tecnicoRaul.estado,
            max_ordenes: tecnicoRaul.limite,
          },
        ],
        error: null,
      }),
    ];
    const consultasOrdenes = [
      consultaSupabase({
        data: [{ tecnico_id: tecnicoRaul.id }],
        error: null,
      }),
      consultaSupabase({ data: [], error: null }),
    ];
    const rpc = vi.fn().mockResolvedValue({
      data: "OR-000701",
      error: null,
    });
    const supabase = {
      from: vi.fn((tabla) =>
        tabla === "tecnicos"
          ? consultasTecnicos.shift()
          : consultasOrdenes.shift()
      ),
      rpc,
    };
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue(supabase);

    const antes = await listarCapacidad();
    expect(antes.tecnicos[0].activas).toBe(1);
    const cancelacion = await cancelarOrden({
      ordenId,
      motivo: "Servicio cancelado por el cliente",
    });
    expect(cancelacion).toMatchObject({ ok: true, codigo: "OR-000701" });
    expect(rpc).toHaveBeenCalledWith("cancelar_orden", {
      p_orden_id: ordenId,
      p_motivo: "Servicio cancelado por el cliente",
    });

    const despues = await listarCapacidad();
    expect(despues.tecnicos[0].activas).toBe(0);
    expect(supabase.from).toHaveBeenCalledTimes(4);
  });
});
