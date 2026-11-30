import { describe, expect, it, vi } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import { prepararAccionesOrden } from "./helpers/acciones-test-utils";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requireRol: mocks.requireRol }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { modificarOrden } from "@/app/agente/ordenes/modificar/actions";

describe("HU07 Modificar orden", () => {
  it("CP-02", async () => {
    const { supabase } = prepararAccionesOrden({ estado: "Asignada" });
    mocks.requireRol.mockResolvedValue(undefined);
    mocks.createClient.mockResolvedValue(supabase);

    const resultado = await modificarOrden({
      ordenId: ordenHu07.id,
      direccion: ordenHu07.direccion,
      telefono: "987654321",
    });

    expect(resultado).toMatchObject({ ok: true, codigo: ordenHu07.codigo });
    expect(supabase.rpc).toHaveBeenCalledWith("modificar_orden", {
      p_orden_id: ordenHu07.id,
      p_direccion: ordenHu07.direccion,
      p_telefono: "987654321",
      p_fecha_visita: null,
      p_franja: null,
      p_actualizar_cita: false,
    });
  });
});
