import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  atencionNueva,
  crearOrden,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/atencion";
import { prepararSupabaseAtencion } from "./helpers/mock-supabase-atencion";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createClient: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: dependencias.push,
    refresh: dependencias.refresh,
  }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import AtencionPage from "@/app/tecnico/mis-ordenes/atencion/page";

describe("HU13 Registrar atención", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-07: muestra autor, fecha y hora de cada atención del historial", async () => {
    const orden = crearOrden({ atenciones: [atencionNueva] });
    const { supabase, consultas } = prepararSupabaseAtencion({
      tecnico: { data: tecnicoActivo, error: null },
      ordenes: { data: orden, error: null },
    });
    dependencias.createClient.mockResolvedValue(supabase);

    render(
      await AtencionPage({
        searchParams: Promise.resolve({ orden: orden.id }),
      })
    );

    const seleccion = consultas.ordenes[0].select.mock.calls[0][0];
    expect(seleccion).toMatch(/atenciones\s*\([^)]*tecnico/i);
    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent.includes(
            `Autor: ${tecnicoActivo.nombre_completo}`
          )
      )
    ).toBeVisible();

    const fechaYHora = screen.getByText(/30\/11\/26.*10:15/);
    expect(fechaYHora).toBeVisible();
    expect(screen.getByText(atencionNueva.diagnostico)).toBeVisible();
  });
});
