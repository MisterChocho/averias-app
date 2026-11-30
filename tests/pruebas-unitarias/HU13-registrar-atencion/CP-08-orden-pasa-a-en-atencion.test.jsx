import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  crearOrden,
  perfilTecnico,
} from "./fixtures/atencion";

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

import { registrarAtencion } from "@/app/tecnico/mis-ordenes/actions";

describe("HU13 Registrar atención", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-08: devuelve En atención cuando la orden asignada se atiende por primera vez", async () => {
    const orden = crearOrden();
    const rpc = vi.fn().mockResolvedValue({
      data: { codigo: orden.codigo, estado: "En atención" },
      error: null,
    });
    dependencias.createClient.mockResolvedValue({ rpc });

    const resultado = await registrarAtencion({
      ordenId: orden.id,
      diagnostico: "cable dañado",
      solucion: "cambio de cable",
    });

    expect(rpc).toHaveBeenCalledWith("registrar_atencion", {
      p_orden_id: orden.id,
      p_diagnostico: "cable dañado",
      p_solucion: "cambio de cable",
    });
    expect(resultado).toMatchObject({
      ok: true,
      codigo: orden.codigo,
      estado: "En atención",
    });
  });
});
