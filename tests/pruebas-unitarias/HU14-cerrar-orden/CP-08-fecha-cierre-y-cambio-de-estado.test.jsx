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

  it("CP-08: envía fecha_cierre y el cambio En atención → Cerrada", async () => {
    const orden = crearOrdenCierre();
    const server = prepararSupabaseCierre({
      tecnico: tecnicoActivo,
      orden,
    });
    dependencias.createServerClient.mockResolvedValue(server.supabase);
    const inicio = Date.now();

    const resultado = await cerrarOrden({
      ordenId: orden.id,
      rutas: [`${orden.id}/evidencia.jpg`],
    });

    const fin = Date.now();
    const { valores, actualizacion } =
      server.consultas.actualizacionesOrden[0];
    const fechaCierre = Date.parse(valores.fecha_cierre);
    expect(resultado).toMatchObject({ ok: true, codigo: orden.codigo });
    expect(valores.estado).toBe("Cerrada");
    expect(Number.isNaN(fechaCierre)).toBe(false);
    expect(fechaCierre).toBeGreaterThanOrEqual(inicio);
    expect(fechaCierre).toBeLessThanOrEqual(fin);
    expect(actualizacion.eq).toHaveBeenNthCalledWith(1, "id", orden.id);
    expect(actualizacion.eq).toHaveBeenNthCalledWith(
      2,
      "tecnico_id",
      tecnicoActivo.id
    );
    expect(actualizacion.eq).toHaveBeenNthCalledWith(
      3,
      "estado",
      "En atención"
    );
  });
});
