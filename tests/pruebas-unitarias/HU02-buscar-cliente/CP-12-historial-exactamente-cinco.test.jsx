import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { cincoAverias } from "./fixtures/averias";
import { clienteJoseDetalle } from "./fixtures/clientes";

describe("CP-12: Historial con exactamente cinco averías", () => {
  it("representa las cinco averías recibidas en la tabla", async () => {
    const user = userEvent.setup();
    configurarDetalleCliente(clienteJoseDetalle, cincoAverias);
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      clienteJoseDetalle.documento
    );

    expect(await screen.findByText("Últimas 5 averías")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(cincoAverias.length + 1);
    for (const averia of cincoAverias) {
      expect(screen.getByText(averia.codigo)).toBeVisible();
    }
  });
});
