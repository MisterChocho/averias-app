import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { crearOrden, perfilTecnico, tecnicoActivo } from "./fixtures/ordenes";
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
  it("CP-06", async () => {
    const orden = crearOrden();
    const { supabase } = prepararSupabaseMisOrdenes({
      tecnico: tecnicoActivo,
      ordenes: [orden],
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
    dependencias.createClient.mockResolvedValue(supabase);

    const pagina = await TecnicoMisOrdenes({
      searchParams: Promise.resolve({}),
    });
    render(pagina);

    const tarjeta = screen
      .getByRole("heading", { name: orden.codigo })
      .closest("section");
    expect(tarjeta).toBeInTheDocument();
    expect(within(tarjeta).getAllByText("Asignada")).toHaveLength(2);
    expect(screen.getByText(/Avería AV-000045 · Eléctrica/)).toBeVisible();
    expect(screen.getByText("Cliente de prueba")).toBeVisible();
    expect(screen.getByText("987654321")).toBeVisible();
    expect(screen.getByText("Jr. Los Pinos 123, Trujillo")).toBeVisible();
    expect(screen.getByText("El equipo no enciende")).toBeVisible();
    const horario = screen.getByText("Horario preferido").parentElement;
    expect(within(horario).getByText("Después de las 17:00")).toBeVisible();
  });
});
