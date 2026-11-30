import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clienteJoseDetalle } from "./fixtures/clientes";

describe("CP-14: Ficha del cliente de solo lectura", () => {
  it("no presenta controles para editar o eliminar datos del cliente", async () => {
    const user = userEvent.setup();
    configurarDetalleCliente(clienteJoseDetalle);
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      clienteJoseDetalle.documento
    );

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /editar|eliminar|borrar/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Solo lectura: no hay botones para editar ni borrar al cliente.")
    ).toBeVisible();
  });
});
