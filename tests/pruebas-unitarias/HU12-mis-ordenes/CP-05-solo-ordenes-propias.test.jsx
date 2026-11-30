import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  crearOrden,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/ordenes";
import { prepararSupabaseMisOrdenes } from "./helpers/mock-supabase-mis-ordenes";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import TecnicoMisOrdenes from "@/app/tecnico/mis-ordenes/page";
import { listarMisOrdenes } from "@/app/tecnico/mis-ordenes/actions";

describe("HU12 Consultar mis órdenes asignadas", () => {
  it("CP-05", async () => {
    const ordenPropia = crearOrden({ codigo: "OR-000051" });
    const { supabase, consultaOrdenes } = prepararSupabaseMisOrdenes({
      tecnico: tecnicoActivo,
      ordenes: [ordenPropia],
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
    dependencias.createClient.mockResolvedValue(supabase);

    const resultado = await listarMisOrdenes();
    expect(resultado.ordenes).toEqual([ordenPropia]);
    expect(consultaOrdenes.eq).toHaveBeenCalledWith(
      "tecnico_id",
      tecnicoActivo.id
    );
    expect(consultaOrdenes.in).toHaveBeenCalledWith("estado", [
      "Asignada",
      "En atención",
    ]);

    const pagina = await TecnicoMisOrdenes({
      searchParams: Promise.resolve({}),
    });
    render(pagina);
    expect(screen.getByRole("heading", { name: ordenPropia.codigo })).toBeVisible();
    expect(screen.queryByText("OR-009999")).not.toBeInTheDocument();
  });
});
