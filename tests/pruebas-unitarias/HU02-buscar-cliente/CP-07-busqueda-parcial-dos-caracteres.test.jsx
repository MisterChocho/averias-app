import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  buscarClienteMock,
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clientesHU02 } from "./fixtures/clientes";

describe("CP-07: Búsqueda parcial con dos caracteres", () => {
  it("encuentra una coincidencia por el prefijo de dos dígitos", async () => {
    const user = userEvent.setup();
    const cliente = clientesHU02[0];
    configurarDetalleCliente(cliente);
    renderBusqueda();

    await user.type(screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }), "90");

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(screen.getByText(cliente.nombre_completo)).toBeVisible();
    expect(buscarClienteMock).toHaveBeenCalledWith(cliente.codigo);
  });
});
