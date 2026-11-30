import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  buscarClienteMock,
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clientesHU02 } from "./fixtures/clientes";

describe("CP-02: Buscar empresa por RUC", () => {
  it("muestra la empresa que coincide con el RUC ingresado", async () => {
    const user = userEvent.setup();
    const empresa = clientesHU02[1];
    configurarDetalleCliente(empresa);
    renderBusqueda();

    await user.type(screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }), empresa.documento);

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(screen.getByText(empresa.nombre_completo)).toBeVisible();
    expect(buscarClienteMock).toHaveBeenCalledWith(empresa.codigo);
  });
});
