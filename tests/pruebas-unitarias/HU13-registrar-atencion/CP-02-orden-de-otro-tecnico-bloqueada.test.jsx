import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  crearOrden,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/atencion";
import { prepararSupabaseAtencion } from "./helpers/mock-supabase-atencion";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createClient: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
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

import AtencionPage from "@/app/tecnico/mis-ordenes/atencion/page";

describe("HU13 Registrar atención", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-02: bloquea la orden asignada a otro técnico", async () => {
    const orden = crearOrden({
      tecnicoId: "66666666-6666-4666-8666-666666666666",
    });
    const rpc = vi.fn();
    const { supabase } = prepararSupabaseAtencion({
      tecnico: { data: tecnicoActivo, error: null },
      ordenes: { data: orden, error: null },
      rpc,
    });
    dependencias.createClient.mockResolvedValue(supabase);

    render(
      await AtencionPage({
        searchParams: Promise.resolve({ orden: orden.id }),
      })
    );

    expect(
      screen.getByText(
        "Solo puedes registrar la atención de órdenes asignadas a ti."
      )
    ).toBeVisible();
    expect(screen.queryByLabelText(/Diagnóstico/)).not.toBeInTheDocument();
    expect(rpc).not.toHaveBeenCalled();
  });
});
