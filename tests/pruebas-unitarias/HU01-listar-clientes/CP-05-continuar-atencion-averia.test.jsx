import React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AgenteAverias from "@/app/agente/averias/page";
import FormularioAveria from "@/app/agente/averias/FormularioAveria";
import { listarClientes } from "@/app/agente/clientes/actions";
import { listarTiposAveria } from "@/app/agente/averias/actions";
import { clientesDePrueba } from "./fixtures/clientes";

vi.mock("@/app/agente/clientes/actions", () => ({
  listarClientes: vi.fn(),
}));

vi.mock("@/app/agente/averias/actions", () => ({
  buscarDuplicada: vi.fn(),
  listarTiposAveria: vi.fn(),
  registrarAveria: vi.fn(),
}));

function encontrarElemento(elemento, tipo) {
  if (!React.isValidElement(elemento)) return null;
  if (elemento.type === tipo) return elemento;

  for (const hijo of React.Children.toArray(elemento.props.children)) {
    const encontrado = encontrarElemento(hijo, tipo);
    if (encontrado) return encontrado;
  }

  return null;
}

describe("CP-05: Continuar atención de avería", () => {
  it("pasa al formulario el ID del cliente recibido en searchParams", async () => {
    listarClientes.mockResolvedValue({
      ok: true,
      clientes: clientesDePrueba,
      vacio: false,
    });
    listarTiposAveria.mockResolvedValue({ ok: true, tipos: [] });

    const elemento = await AgenteAverias({
      searchParams: Promise.resolve({ cliente: clientesDePrueba[1].id }),
    });
    const formulario = encontrarElemento(elemento, FormularioAveria);

    expect(formulario).not.toBeNull();
    expect(formulario.props.clienteInicial).toBe(clientesDePrueba[1].id);
    expect(formulario.props.clientes).toEqual(clientesDePrueba);
  });

  it("muestra la ficha correspondiente al cliente inicial", () => {
    const cliente = clientesDePrueba[1];
    render(
      <FormularioAveria
        clientes={clientesDePrueba}
        tipos={[]}
        clienteInicial={cliente.id}
      />
    );

    expect(screen.getByLabelText(/Cliente/)).toHaveValue(cliente.id);

    const ficha = within(screen.getByRole("complementary"));
    expect(ficha.getByText(cliente.nombre_completo)).toBeInTheDocument();
    expect(ficha.getByText(cliente.codigo)).toBeInTheDocument();
    expect(ficha.getByText(cliente.documento)).toBeInTheDocument();
    expect(ficha.getByText(cliente.telefono)).toBeInTheDocument();
  });
});
