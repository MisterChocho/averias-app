import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  configurarDetalleCliente,
  renderBusqueda,
} from "./helpers/ui-test-utils";
import { clienteJoseDetalle } from "./fixtures/clientes";

describe("CP-08: Visualización de todos los datos del cliente", () => {
  it("muestra nombre, código, documento, teléfono, correo y dirección", async () => {
    const user = userEvent.setup();
    configurarDetalleCliente(clienteJoseDetalle);
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      clienteJoseDetalle.documento
    );

    expect(await screen.findByText("Cliente encontrado")).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.nombre_completo)).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.codigo)).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.documento)).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.telefono)).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.correo)).toBeVisible();
    expect(screen.getByText(clienteJoseDetalle.direccion)).toBeVisible();
  });
});
