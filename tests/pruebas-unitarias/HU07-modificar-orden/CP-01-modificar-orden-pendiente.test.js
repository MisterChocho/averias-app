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
  it("CP-01", async () => {
    const { supabase } = prepararAccionesOrden({ estado: "Pendiente" });
    mocks.requireRol.mockResolvedValue(undefined);
    mocks.createClient.mockResolvedValue(supabase);

    const resultado = await modificarOrden({
      ordenId: ordenHu07.id,
      direccion: "Jr. Nueva dirección 456",
      telefono: ordenHu07.telefono,
    });

    expect(resultado).toMatchObject({ ok: true, codigo: ordenHu07.codigo });
    expect(supabase.rpc).toHaveBeenCalledWith("modificar_orden", {
      p_orden_id: ordenHu07.id,
      p_direccion: "Jr. Nueva dirección 456",
      p_telefono: ordenHu07.telefono,
      p_fecha_visita: null,
      p_franja: null,
      p_actualizar_cita: false,
    });
  });
});
