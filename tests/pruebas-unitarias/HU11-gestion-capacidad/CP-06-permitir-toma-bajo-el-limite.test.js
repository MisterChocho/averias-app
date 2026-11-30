import { beforeEach, describe, expect, it, vi } from "vitest";
import { respuestaDisponibles } from "./fixtures/capacidad";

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
  autoasignarOrden,
  listarOrdenesDisponibles,
} from "@/app/tecnico/disponibles/actions";

describe("HU Gestión de capacidad de técnicos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-06", async () => {
    const ordenId = "44444444-4444-4444-8444-444444444444";
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: respuestaDisponibles({ activas: 1, maximo: 3 }),
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          codigo: "OR-000401",
          ordenes_activas: 2,
          max_ordenes: 3,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: respuestaDisponibles({ activas: 2, maximo: 3 }),
        error: null,
      });
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue({ rpc });

    const previa = await listarOrdenesDisponibles();
    expect(previa.tecnico.ordenesActivas).toBe(1);
    expect(previa.tecnico.puedeAutoasignarse).toBe(true);

    const asignacion = await autoasignarOrden(ordenId);
    expect(asignacion).toMatchObject({
      ok: true,
      codigo: "OR-000401",
      ordenesActivas: 2,
      maximo: 3,
    });
    expect(rpc).toHaveBeenNthCalledWith(2, "autoasignar_orden", {
      p_orden_id: ordenId,
    });

    const posterior = await listarOrdenesDisponibles();
    expect(posterior.tecnico.ordenesActivas).toBe(2);
    expect(posterior.tecnico.maxOrdenes).toBe(3);
    expect(posterior.tecnico.puedeAutoasignarse).toBe(true);
  });
});
