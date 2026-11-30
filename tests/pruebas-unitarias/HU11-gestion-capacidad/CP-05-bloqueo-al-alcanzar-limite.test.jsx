import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { tecnicoRaul, respuestaDisponibles } from "./fixtures/capacidad";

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

import TecnicoDisponibles from "@/app/tecnico/disponibles/page";
import { autoasignarOrden } from "@/app/tecnico/disponibles/actions";

describe("HU Gestión de capacidad de técnicos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-05", async () => {
    const ordenId = "33333333-3333-4333-8333-333333333333";
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: respuestaDisponibles({
          activas: 3,
          maximo: 3,
          ordenes: [
            {
              id: ordenId,
              codigo: "OR-000301",
              averia_codigo: "AV-000301",
              tipo: "Eléctrica",
              cliente: "Cliente de prueba",
              zona: "Trujillo Centro",
              direccion_atencion: "Dirección de prueba",
              descripcion: "Descripción de prueba",
            },
          ],
        }),
        error: null,
      })
      .mockResolvedValueOnce({
        data: null,
        error: {
          code: "P0001",
          message:
            "Ya tienes el máximo de órdenes activas (3 de 3). Termina una para tomar otra.",
        },
      });
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue({ rpc });

    render(await TecnicoDisponibles());
    expect(screen.getByRole("button", { name: "Tomar orden" })).toBeDisabled();

    const resultado = await autoasignarOrden(ordenId);
    expect(resultado.ok).toBe(false);
    expect(resultado.error).toBeTruthy();
    expect(rpc).toHaveBeenNthCalledWith(2, "autoasignar_orden", {
      p_orden_id: ordenId,
    });
  });
});
