import { describe, expect, it, vi } from "vitest";
import { ordenPendiente, tecnicoOrden } from "./fixtures/orden";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

import { listarOrdenesDisponibles } from "@/app/tecnico/disponibles/actions";
import { cargarOrdenParaAtencion } from "@/app/tecnico/mis-ordenes/actions";

function consultaConRespuesta(respuesta) {
  const consulta = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn().mockResolvedValue(respuesta),
  };
  consulta.select.mockReturnValue(consulta);
  consulta.eq.mockReturnValue(consulta);
  return consulta;
}

describe("HU08 Cancelar orden", () => {
  it("CP-08", async () => {
    const perfilId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
    const ordenCancelada = {
      ...ordenPendiente,
      estado: "Cancelada",
      tecnico_id: tecnicoOrden.id,
      atenciones: [],
    };
    const tecnicos = consultaConRespuesta({
      data: { ...tecnicoOrden, estado: "Activo", perfil_id: perfilId },
      error: null,
    });
    const ordenes = consultaConRespuesta({ data: ordenCancelada, error: null });
    const supabase = {
      rpc: vi.fn().mockResolvedValue({
        data: {
          tecnico: {
            nombre_completo: tecnicoOrden.nombre_completo,
            max_ordenes: 3,
            ordenes_activas: 0,
            puede_autoasignarse: true,
          },
          ordenes: [],
        },
        error: null,
      }),
      from: vi.fn((tabla) => (tabla === "tecnicos" ? tecnicos : ordenes)),
    };
    dependencias.requireRol.mockResolvedValue({ user: { id: perfilId } });
    dependencias.createClient.mockResolvedValue(supabase);

    const disponibles = await listarOrdenesDisponibles();
    expect(disponibles).toMatchObject({ ok: true, ordenes: [] });
    expect(supabase.rpc).toHaveBeenCalledWith("listar_ordenes_disponibles");

    const atencion = await cargarOrdenParaAtencion(ordenCancelada.id);
    expect(atencion).toEqual({
      ok: false,
      error: "Esta orden está «Cancelada» y ya no admite registrar atención.",
    });
  });
});
