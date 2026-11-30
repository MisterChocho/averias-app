import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clienteJoseDetalle } from "./fixtures/clientes";

describe("CP-13: Cliente sin averías registradas", () => {
  it("muestra el mensaje correspondiente cuando el historial está vacío", async () => {
    const user = userEvent.setup();
    configurarDetalleCliente(clienteJoseDetalle, []);
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      clienteJoseDetalle.documento
    );

    expect(
      await screen.findByText("Este cliente no tiene averías registradas")
    ).toBeVisible();
  });
});
