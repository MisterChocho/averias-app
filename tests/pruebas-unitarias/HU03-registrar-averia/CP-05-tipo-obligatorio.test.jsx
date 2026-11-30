import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-05: El tipo de avería es obligatorio.", () => {
  it("muestra la validación y bloquea el envío si no se eligió tipo", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.type(screen.getByLabelText(/Descripción/), "Falla de prueba");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));

    expect(
      screen.getByText("El tipo de avería es obligatorio")
    ).toBeVisible();
    expect(registrarAveriaMock).not.toHaveBeenCalled();
  });
});
