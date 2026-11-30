import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { cincoAverias } from "./fixtures/averias";
import { clienteJoseDetalle } from "./fixtures/clientes";

describe("CP-11: Visualización de las columnas del historial", () => {
  it("muestra las columnas Código, Fecha, Tipo y Estado", async () => {
    const user = userEvent.setup();
    configurarDetalleCliente(clienteJoseDetalle, cincoAverias);
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      clienteJoseDetalle.documento
    );

    expect(await screen.findByText("Últimas 5 averías")).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Código" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Fecha" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Tipo" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Estado" })).toBeVisible();
  });
});
