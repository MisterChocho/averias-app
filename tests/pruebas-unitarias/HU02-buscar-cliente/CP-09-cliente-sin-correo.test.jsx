import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clientesHU02 } from "./fixtures/clientes";

describe("CP-09: Cliente sin correo registrado", () => {
  it("muestra un guion en el campo Correo cuando no hay correo", async () => {
    const user = userEvent.setup();
    const cliente = clientesHU02[2];
    configurarDetalleCliente(cliente);
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      cliente.documento
    );

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    const correo = screen.getByText("Correo").parentElement;
    expect(correo.querySelector("dd")).toHaveTextContent("—");
  });
});
