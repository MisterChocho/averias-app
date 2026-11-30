import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-22: Antes de guardar se solicita confirmación.", () => {
  it("solicita confirmación sin invocar aún el registro", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");
    await user.type(screen.getByLabelText(/Descripción/), "Falla confirmable");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));

    expect(
      await screen.findByText(/¿Confirmas el registro de la avería/)
    ).toBeVisible();
    expect(registrarAveriaMock).not.toHaveBeenCalled();
  });
});
