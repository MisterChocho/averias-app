import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  buscarClienteMock,
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clienteJoseDetalle, clientesHU02 } from "./fixtures/clientes";

describe("CP-03: Buscar por nombre con o sin tildes", () => {
  it("encuentra el mismo cliente con nombre acentuado y sin tildes", async () => {
    const user = userEvent.setup();
    configurarDetalleCliente(clienteJoseDetalle);
    renderBusqueda();
    const campo = screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ });

    await user.type(campo, "Jose");
    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.nombre_completo)).toBeVisible();

    await user.clear(campo);
    await user.type(campo, "José");

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(buscarClienteMock).toHaveBeenCalledTimes(2);
    expect(buscarClienteMock).toHaveBeenNthCalledWith(1, clientesHU02[0].codigo);
    expect(buscarClienteMock).toHaveBeenNthCalledWith(2, clientesHU02[0].codigo);
  });
});
