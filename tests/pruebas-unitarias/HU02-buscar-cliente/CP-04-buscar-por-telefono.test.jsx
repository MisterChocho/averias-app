import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  buscarClienteMock,
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clientesHU02 } from "./fixtures/clientes";

describe("CP-04: Buscar por teléfono", () => {
  it("muestra el cliente que coincide con el teléfono ingresado", async () => {
    const user = userEvent.setup();
    const cliente = clientesHU02[2];
    configurarDetalleCliente(cliente);
    renderBusqueda();

    await user.type(screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }), cliente.telefono);

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(screen.getByText(cliente.nombre_completo)).toBeVisible();
    expect(buscarClienteMock).toHaveBeenCalledWith(cliente.codigo);
  });
});
