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

describe("HU12 Consultar mis órdenes asignadas", () => {
  it("CP-04", async () => {
    const asignada = crearOrden({ codigo: "OR-000041", estado: "Asignada" });
    const enAtencion = crearOrden({
      id: "44444444-4444-4444-8444-444444444444",
      codigo: "OR-000042",
      estado: "En atención",
    });
    const { supabase, consultaOrdenes } = prepararSupabaseMisOrdenes({
      tecnico: tecnicoActivo,
      ordenes: [asignada, enAtencion],
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
    dependencias.createClient.mockResolvedValue(supabase);

    const pagina = await TecnicoMisOrdenes({
      searchParams: Promise.resolve({}),
    });
    render(pagina);

    expect(consultaOrdenes.in).toHaveBeenCalledWith("estado", [
      "Asignada",
      "En atención",
    ]);
    expect(screen.getByRole("heading", { name: asignada.codigo })).toBeVisible();
    expect(screen.getByRole("heading", { name: enAtencion.codigo })).toBeVisible();
    expect(screen.queryByText("Cerrada")).not.toBeInTheDocument();
    expect(screen.queryByText("Cancelada")).not.toBeInTheDocument();
  });
});
