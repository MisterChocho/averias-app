import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import ClientesLista from "@/app/agente/clientes/ClientesLista";
import { listarClientes } from "@/app/agente/clientes/actions";
import { configurarConsultaClientes } from "./helpers/mock-consulta-clientes";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

describe("CP-08: Lista de clientes vacía", () => {
  it("consulta y muestra exactamente el mensaje de lista vacía", async () => {
    requireRol.mockResolvedValue(undefined);
    const consulta = configurarConsultaClientes(createClient, {
      data: [],
      error: null,
    });

    const resultado = await listarClientes();
    expect(consulta.order).toHaveBeenCalledWith("nombre_completo", {
      ascending: true,
    });
    expect(resultado).toEqual({
      ok: true,
      clientes: [],
      vacio: true,
      mensaje: "No hay clientes registrados",
    });

    render(<ClientesLista resultado={resultado} />);

    expect(
      screen.getByText("No hay clientes registrados", { exact: true })
    ).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
