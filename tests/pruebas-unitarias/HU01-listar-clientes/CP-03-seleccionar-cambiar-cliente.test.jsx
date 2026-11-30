import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ClientesLista from "@/app/agente/clientes/ClientesLista";
import { clientesDePrueba } from "./fixtures/clientes";

const routerMocks = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: routerMocks.refresh }),
}));

describe("CP-03: Seleccionar y cambiar cliente", () => {
  it("actualiza la ficha y el enlace cuando se selecciona otro cliente", async () => {
    const user = userEvent.setup();
    render(
      <ClientesLista
        resultado={{ ok: true, clientes: clientesDePrueba, vacio: false }}
      />
    );

    const filas = screen.getAllByRole("row").slice(1);
    await user.click(within(filas[0]).getByRole("button", { name: "Seleccionar" }));

    expect(
      screen.getByRole("link", { name: /Continuar atención: registrar avería/ })
    ).toHaveAttribute("href", "/agente/averias?cliente=cliente-ana");

    await user.click(within(filas[1]).getByRole("button", { name: "Seleccionar" }));

    const ficha = screen.getByText("Cliente seleccionado").closest("section");
    expect(within(ficha).getByText(clientesDePrueba[1].nombre_completo)).toBeInTheDocument();
    expect(within(ficha).getByText(clientesDePrueba[1].codigo)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Continuar atención: registrar avería/ })
    ).toHaveAttribute("href", "/agente/averias?cliente=cliente-bruno");
    expect(
      within(filas[1]).getByRole("button", { name: "Seleccionado" })
    ).toBeInTheDocument();
  });
});
