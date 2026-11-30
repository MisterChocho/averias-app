import { describe, expect, it, vi } from "vitest";
import { ordenPendiente } from "./fixtures/orden";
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
  it("CP-05", async () => {
    const supabase = crearSupabaseRpcMock({ data: ordenPendiente.codigo });
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue(supabase);

    const resultado = await cancelarOrden({
      ordenId: ordenPendiente.id,
      motivo: "Cliente ya no requiere el servicio",
    });

    expect(resultado).toMatchObject({
      ok: true,
      codigo: ordenPendiente.codigo,
    });
    expect(supabase.rpc).toHaveBeenCalledWith("cancelar_orden", {
      p_orden_id: ordenPendiente.id,
      p_motivo: "Cliente ya no requiere el servicio",
    });
  });
});
