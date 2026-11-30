import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ClientesLista from "@/app/agente/clientes/ClientesLista";
import FormularioAveria from "@/app/agente/averias/FormularioAveria";
import { clientesDePrueba } from "./fixtures/clientes";

const routerMocks = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: routerMocks.refresh }),
}));

vi.mock("@/app/agente/averias/actions", () => ({
  buscarDuplicada: vi.fn(),
  registrarAveria: vi.fn(),
}));

describe("CP-04: Continuar atención sin selección", () => {
  it("no presenta el enlace para continuar mientras no se seleccione un cliente", () => {
    render(
      <ClientesLista
        resultado={{ ok: true, clientes: clientesDePrueba, vacio: false }}
      />
    );

    expect(
      screen.queryByRole("link", { name: /Continuar atención: registrar avería/ })
    ).not.toBeInTheDocument();
  });

  it("mantiene deshabilitado el registro de avería cuando no hay cliente inicial", () => {
    render(
      <FormularioAveria
        clientes={clientesDePrueba}
        tipos={[]}
        clienteInicial=""
      />
    );

    expect(screen.getByRole("button", { name: "Registrar avería" })).toBeDisabled();
    expect(
      screen.getByText("Selecciona un cliente para habilitar el registro.")
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Cliente/)).toHaveValue("");
  });
});
