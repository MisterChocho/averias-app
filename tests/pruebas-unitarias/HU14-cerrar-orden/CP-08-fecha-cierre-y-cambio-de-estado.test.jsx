import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  crearOrdenCierre,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/orden-cierre";
import { prepararSupabaseCierre } from "./helpers/mock-supabase-cierre";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createServerClient: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createServerClient,
}));

vi.mock("next/cache", () => ({
  revalidatePath: dependencias.revalidatePath,
}));

import { cerrarOrden } from "@/app/tecnico/mis-ordenes/cerrar/actions";

describe("HU14 Cerrar orden", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-08: delega el estado y la fecha de cierre a la transacción de la base", async () => {
    const orden = crearOrdenCierre();
    const server = prepararSupabaseCierre({
      tecnico: tecnicoActivo,
      orden,
    });
    dependencias.createServerClient.mockResolvedValue(server.supabase);

    const resultado = await cerrarOrden({
      ordenId: orden.id,
      rutas: [`${orden.id}/evidencia.jpg`],
    });

    expect(resultado).toMatchObject({ ok: true, codigo: orden.codigo });
    expect(server.supabase.rpc).toHaveBeenCalledWith("cerrar_orden_con_cobertura", {
      p_orden_id: orden.id, p_rutas: [`${orden.id}/evidencia.jpg`], p_motivo: null, p_importe_esperado: null,
    });
    expect(server.supabase.from).not.toHaveBeenCalled();
  });
});
