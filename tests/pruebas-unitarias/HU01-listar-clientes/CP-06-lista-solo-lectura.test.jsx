import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import ClientesLista from "@/app/agente/clientes/ClientesLista";
import { listarClientes } from "@/app/agente/clientes/actions";
import { clientesDePrueba } from "./fixtures/clientes";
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

describe("CP-06: Lista de solo lectura", () => {
  it("no muestra controles para editar o eliminar clientes", () => {
    render(
      <ClientesLista
        resultado={{ ok: true, clientes: clientesDePrueba, vacio: false }}
      />
    );

    expect(
      screen.queryByRole("button", { name: /editar|eliminar|borrar/i })
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Seleccionar" })).toHaveLength(
      clientesDePrueba.length
    );
  });

  it("consulta clientes sin invocar operaciones de escritura", async () => {
    requireRol.mockResolvedValue(undefined);
    const consulta = configurarConsultaClientes(createClient, {
      data: clientesDePrueba,
      error: null,
    });

    await listarClientes();

    expect(consulta.select).toHaveBeenCalledOnce();
    expect(consulta.insert).not.toHaveBeenCalled();
    expect(consulta.update).not.toHaveBeenCalled();
    expect(consulta.deleteRows).not.toHaveBeenCalled();
  });
});
