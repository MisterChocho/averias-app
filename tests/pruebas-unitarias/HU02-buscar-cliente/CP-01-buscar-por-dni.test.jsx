import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  buscarClienteMock,
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clienteJoseDetalle, clientesHU02 } from "./fixtures/clientes";

describe("CP-01: Buscar cliente por DNI", () => {
  it("muestra el cliente que coincide con el DNI ingresado", async () => {
    const user = userEvent.setup();
    configurarDetalleCliente(clienteJoseDetalle);
    renderBusqueda();

    await user.type(screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }), "12345678");

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.nombre_completo)).toBeVisible();
    expect(buscarClienteMock).toHaveBeenCalledWith(clientesHU02[0].codigo);
  });
});
