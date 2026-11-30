import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ClientesLista from "@/app/agente/clientes/ClientesLista";
import { clientesDePrueba } from "./fixtures/clientes";

const routerMocks = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: routerMocks.refresh }),
}));

describe("CP-02: Datos mínimos de cada registro", () => {
  it("muestra nombre completo, código, DNI/RUC y teléfono para cada cliente", () => {
    render(
      <ClientesLista
        resultado={{ ok: true, clientes: clientesDePrueba, vacio: false }}
      />
    );

    const filas = screen.getAllByRole("row").slice(1);

    for (const [indice, cliente] of clientesDePrueba.entries()) {
      const fila = filas[indice];

      expect(within(fila).getByText(cliente.nombre_completo)).toBeInTheDocument();
      expect(within(fila).getByText(cliente.codigo)).toBeInTheDocument();
      expect(within(fila).getByText(cliente.documento)).toBeInTheDocument();
      expect(within(fila).getByText(cliente.telefono)).toBeInTheDocument();
    }

    expect(
      screen.getByRole("columnheader", { name: "Nombre completo" })
    ).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Código" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "DNI/RUC" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Teléfono" })).toBeInTheDocument();
  });
});
