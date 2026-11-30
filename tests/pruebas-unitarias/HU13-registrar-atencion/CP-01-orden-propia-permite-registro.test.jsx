import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  push: vi.fn(),
  refresh: vi.fn(),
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
import { registrarAtencion } from "@/app/tecnico/mis-ordenes/actions";

describe("HU13 Registrar atención", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-01: permite registrar una atención en una orden propia", async () => {
    const user = userEvent.setup();
    const orden = crearOrden();
    const rpc = vi.fn().mockResolvedValue({
      data: { codigo: orden.codigo, estado: "En atención" },
      error: null,
    });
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
    expect(screen.getByLabelText(/Diagnóstico/)).toBeVisible();

    await user.type(screen.getByLabelText(/Diagnóstico/), "cable dañado");
    await user.type(
      screen.getByLabelText(/Solución aplicada/),
      "cambio de cable"
    );
    await user.click(
      screen.getByRole("button", { name: "Registrar atención" })
    );
    await user.click(screen.getByRole("button", { name: "Sí, registrar" }));

    await waitFor(() => {
      expect(rpc).toHaveBeenCalledWith("registrar_atencion", {
        p_orden_id: orden.id,
        p_diagnostico: "cable dañado",
        p_solucion: "cambio de cable",
      });
      expect(dependencias.push).toHaveBeenCalledWith(
        `/tecnico/mis-ordenes?atendida=${encodeURIComponent(orden.codigo)}`
      );
    });
    expect(dependencias.revalidatePath).toHaveBeenCalledWith(
      "/tecnico/mis-ordenes"
    );
  });
});
