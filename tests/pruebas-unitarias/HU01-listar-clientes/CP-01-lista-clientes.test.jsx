import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import ClientesLista from "@/app/agente/clientes/ClientesLista";
import { listarClientes } from "@/app/agente/clientes/actions";
import { clientesDePrueba } from "./fixtures/clientes";
import { configurarConsultaClientes } from "./helpers/mock-consulta-clientes";

const routerMocks = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: routerMocks.refresh }),
}));

describe("CP-01: Lista de clientes registrados", () => {
  beforeEach(() => {
    requireRol.mockResolvedValue(undefined);
  });

  it("consulta los campos de los clientes y solicita orden ascendente por nombre", async () => {
    const consulta = configurarConsultaClientes(createClient, {
      data: clientesDePrueba,
      error: null,
    });

    const resultado = await listarClientes();

    expect(requireRol).toHaveBeenCalledWith("agente");
    expect(consulta.from).toHaveBeenCalledWith("clientes");
    expect(consulta.select).toHaveBeenCalledWith(
      "id, codigo, nombre_completo, documento, telefono"
    );
    expect(consulta.order).toHaveBeenCalledWith("nombre_completo", {
      ascending: true,
    });
    expect(resultado).toEqual({
      ok: true,
      clientes: clientesDePrueba,
      vacio: false,
    });
  });

  it("representa todos los clientes recibidos una sola vez y en el orden recibido", () => {
    render(
      <ClientesLista
        resultado={{ ok: true, clientes: clientesDePrueba, vacio: false }}
      />
    );

    const filas = screen.getAllByRole("row").slice(1);
    const nombresEnFilas = filas.map((fila) =>
      clientesDePrueba.find((cliente) =>
        within(fila).queryByText(cliente.nombre_completo)
      )?.nombre_completo
    );
    const nombresEsperados = clientesDePrueba.map(
      (cliente) => cliente.nombre_completo
    );

    expect(screen.getByText("2 clientes")).toBeInTheDocument();
    expect(filas).toHaveLength(clientesDePrueba.length);
    expect(nombresEnFilas).toEqual(nombresEsperados);
    expect(new Set(nombresEnFilas).size).toBe(clientesDePrueba.length);
  });
});
