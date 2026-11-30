import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { perfilTecnico, tecnicoActivo } from "./fixtures/ordenes";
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
  it("CP-09", async () => {
    const { supabase } = prepararSupabaseMisOrdenes({
      tecnico: tecnicoActivo,
      ordenes: [],
    });
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
    dependencias.createClient.mockResolvedValue(supabase);

    const pagina = await TecnicoMisOrdenes({
      searchParams: Promise.resolve({}),
    });
    render(pagina);

    expect(screen.getByText("No tienes órdenes asignadas")).toBeVisible();
  });
});
