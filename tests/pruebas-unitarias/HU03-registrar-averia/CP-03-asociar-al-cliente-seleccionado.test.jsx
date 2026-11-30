import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaSimpleRegistrada,
  clientesRegistro,
} from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-03: La avería queda asociada exclusivamente al cliente seleccionado.", () => {
  it("envía únicamente el ID del cliente seleccionado junto con los datos del reporte", async () => {
    const user = userEvent.setup();
    const cliente = clientesRegistro[1];
    renderFormularioAveria();
    registrarAveriaMock.mockResolvedValue({
      ok: true,
      averia: averiaSimpleRegistrada,
    });

    await user.selectOptions(screen.getByLabelText(/Cliente/), cliente.id);
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");
    await user.type(screen.getByLabelText(/Descripción/), "Falla en prueba");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));
    await user.click(await screen.findByRole("button", { name: /Sí, registrar/ }));

    expect(registrarAveriaMock).toHaveBeenCalledTimes(1);
    expect(registrarAveriaMock).toHaveBeenCalledWith({
      clienteId: cliente.id,
      tipoId: "1",
      descripcion: "Falla en prueba",
    });
  });
});
