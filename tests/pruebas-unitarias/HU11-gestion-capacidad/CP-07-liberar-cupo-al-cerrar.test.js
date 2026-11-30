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

import { cerrarOrden } from "@/app/tecnico/mis-ordenes/actions";
import {
  autoasignarOrden,
  listarOrdenesDisponibles,
} from "@/app/tecnico/disponibles/actions";

describe("HU Gestión de capacidad de técnicos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-07", async () => {
    const ordenCerradaId = "55555555-5555-4555-8555-555555555555";
    const nuevaOrdenId = "66666666-6666-4666-8666-666666666666";
    const evidencia = {
      name: "evidencia.jpg",
      size: 20,
      type: "image/jpeg",
      arrayBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
    };
    const formData = {
      get: vi.fn((campo) =>
        campo === "ordenId" ? ordenCerradaId : null
      ),
      getAll: vi.fn((campo) =>
        campo === "evidencias" ? [evidencia] : []
      ),
    };
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: respuestaDisponibles({
          activas: 3,
          maximo: 3,
          puedeAutoasignarse: false,
        }),
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          codigo: "OR-000501",
          estado: "Cerrada",
          fecha_cierre: "2026-11-30T12:00:00.000Z",
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: respuestaDisponibles({ activas: 2, maximo: 3 }),
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          codigo: "OR-000502",
          ordenes_activas: 3,
          max_ordenes: 3,
        },
        error: null,
      });
    const bucket = {
      upload: vi.fn().mockResolvedValue({ error: null }),
      remove: vi.fn().mockResolvedValue({ error: null }),
    };
    const storage = { from: vi.fn(() => bucket) };
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue({ rpc, storage });

    const previa = await listarOrdenesDisponibles();
    expect(previa.tecnico.ordenesActivas).toBe(3);
    const cerrado = await cerrarOrden(formData);
    expect(cerrado).toMatchObject({
      ok: true,
      codigo: "OR-000501",
      estado: "Cerrada",
    });
    expect(rpc).toHaveBeenNthCalledWith(
      2,
      "cerrar_orden",
      expect.objectContaining({ p_orden_id: ordenCerradaId })
    );

    const despuesDelCierre = await listarOrdenesDisponibles();
    expect(despuesDelCierre.tecnico.ordenesActivas).toBe(2);
    const asignacion = await autoasignarOrden(nuevaOrdenId);
    expect(asignacion).toMatchObject({
      ok: true,
      ordenesActivas: 3,
      maximo: 3,
    });
    expect(rpc).toHaveBeenNthCalledWith(4, "autoasignar_orden", {
      p_orden_id: nuevaOrdenId,
    });
  });
});
