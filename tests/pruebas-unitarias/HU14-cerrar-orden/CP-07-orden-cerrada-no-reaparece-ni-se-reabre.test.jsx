import { render, screen } from "@testing-library/react";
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
  createBrowserClient: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createServerClient,
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: dependencias.createBrowserClient,
}));

vi.mock("next/cache", () => ({
  revalidatePath: dependencias.revalidatePath,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import CerrarOrdenPage from "@/app/tecnico/mis-ordenes/cerrar/page";
import { cerrarOrden } from "@/app/tecnico/mis-ordenes/cerrar/actions";
import { listarMisOrdenes } from "@/app/tecnico/mis-ordenes/actions";

function consultaLista({ respuesta, resultado }) {
  const consulta = {};
  for (const metodo of ["select", "eq", "in", "order"]) {
    consulta[metodo] = vi.fn().mockReturnValue(consulta);
  }
  consulta.maybeSingle = vi.fn().mockResolvedValue(respuesta);
  consulta.then = (resolve, reject) =>
    Promise.resolve(resultado).then(resolve, reject);
  return consulta;
}

describe("HU14 Cerrar orden", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-07: una orden cerrada se bloquea y se excluye de Mis órdenes activas", async () => {
    const orden = crearOrdenCierre({ estado: "Cerrada" });
    const { supabase, consultas } = prepararSupabaseCierre({
      tecnico: tecnicoActivo,
      orden,
    });
    dependencias.createServerClient.mockResolvedValue(supabase);

    render(
      await CerrarOrdenPage({
        searchParams: Promise.resolve({ orden: orden.id }),
      })
    );
    expect(screen.getByText("Esta orden ya está cerrada.")).toBeVisible();
    expect(screen.queryByLabelText(/Fotografías/)).not.toBeInTheDocument();

    const reintento = await cerrarOrden({
      ordenId: orden.id,
      rutas: [`${orden.id}/evidencia.jpg`],
    });
    expect(reintento).toMatchObject({
      ok: false,
      error: "Esta orden ya está cerrada.",
    });
    expect(consultas.insercionesEvidencia).toHaveLength(0);
    expect(consultas.actualizacionesOrden).toHaveLength(0);

    const tecnicoQuery = consultaLista({
      respuesta: { data: tecnicoActivo, error: null },
    });
    const ordenesQuery = consultaLista({
      resultado: { data: [], error: null },
    });
    dependencias.createServerClient.mockResolvedValue({
      from: vi.fn((tabla) =>
        tabla === "tecnicos" ? tecnicoQuery : ordenesQuery
      ),
    });
    const resultadoLista = await listarMisOrdenes();

    expect(ordenesQuery.in).toHaveBeenCalledWith("estado", [
      "Asignada",
      "En atención",
    ]);
    expect(resultadoLista).toMatchObject({ ok: true, ordenes: [] });
  });
});
