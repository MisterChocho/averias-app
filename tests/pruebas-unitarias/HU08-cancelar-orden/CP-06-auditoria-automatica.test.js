import { describe, expect, it, vi } from "vitest";
import { ordenAsignada } from "./fixtures/orden";
import { crearSupabaseRpcMock } from "./helpers/supabase-rpc-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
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

describe("HU08 Cancelar orden", () => {
  it("CP-06", async () => {
    const supabase = crearSupabaseRpcMock({ data: ordenAsignada.codigo });
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue(supabase);

    const resultado = await cancelarOrden({
      ordenId: ordenAsignada.id,
      motivo: "Orden solicitada por error",
    });

    expect(resultado.ok).toBe(true);
    expect(supabase.rpc).toHaveBeenCalledWith("cancelar_orden", {
      p_orden_id: ordenAsignada.id,
      p_motivo: "Orden solicitada por error",
    });
    const parametros = supabase.rpc.mock.calls[0][1];
    expect(parametros).not.toHaveProperty("cancelado_por");
    expect(parametros).not.toHaveProperty("fecha_cancelacion");
  });
});
