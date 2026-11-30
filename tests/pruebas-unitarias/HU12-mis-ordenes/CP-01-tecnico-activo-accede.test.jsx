import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { crearOrden, perfilTecnico, tecnicoActivo } from "./fixtures/ordenes";
import { prepararSupabaseMisOrdenes } from "./helpers/mock-supabase-mis-ordenes";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

vi.mock("next/navigation", () => ({
  redirect: dependencias.redirect,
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
  it("CP-01", async () => {
    const orden = crearOrden();
    const { supabase: consultas } = prepararSupabaseMisOrdenes({
      tecnico: tecnicoActivo,
      ordenes: [orden],
    });
    const perfil = {
      select: vi.fn(),
      eq: vi.fn(),
      single: vi.fn().mockResolvedValue({
        data: { ...perfilTecnico, rol: "tecnico" },
        error: null,
      }),
    };
    perfil.select.mockReturnValue(perfil);
    perfil.eq.mockReturnValue(perfil);
    const supabase = {
      ...consultas,
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: perfilTecnico },
        }),
      },
      from: vi.fn((tabla) =>
        tabla === "perfiles" ? perfil : consultas.from(tabla)
      ),
    };
    dependencias.redirect.mockImplementation((ruta) => {
      throw new Error(`REDIRECT:${ruta}`);
    });
    dependencias.createClient.mockResolvedValue(supabase);

    const pagina = await TecnicoMisOrdenes({
      searchParams: Promise.resolve({}),
    });
    render(pagina);

    expect(perfil.eq).toHaveBeenCalledWith("id", perfilTecnico.id);
    expect(screen.getByRole("heading", { name: "Mis órdenes" })).toBeVisible();
    expect(screen.getByRole("heading", { name: orden.codigo })).toBeVisible();
  });
});
