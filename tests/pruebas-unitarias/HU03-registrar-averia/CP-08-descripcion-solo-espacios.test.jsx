import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-08: Se rechazan descripciones que contienen únicamente espacios.", () => {
  it("rechaza espacios y no llama la acción de registro", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");
    await user.type(screen.getByLabelText(/Descripción/), "     ");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));

    expect(
      screen.getByText("La descripción es obligatoria")
    ).toBeVisible();
    expect(registrarAveriaMock).not.toHaveBeenCalled();
  });
});
