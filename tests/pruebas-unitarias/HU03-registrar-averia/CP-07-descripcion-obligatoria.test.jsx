import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-07: La descripción es obligatoria.", () => {
  it("muestra la validación y bloquea el envío si falta descripción", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));

    expect(
      screen.getByText("La descripción es obligatoria")
    ).toBeVisible();
    expect(registrarAveriaMock).not.toHaveBeenCalled();
  });
});
