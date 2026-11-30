import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-25: Si faltan tipo y descripción, se resaltan ambos campos y se bloquea el registro.", () => {
  it("resalta ambos campos y bloquea el registro", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));

    const tipo = screen.getByLabelText(/Tipo de avería/);
    const descripcion = screen.getByLabelText(/Descripción/);

    expect(
      screen.getByText("El tipo de avería es obligatorio")
    ).toBeVisible();
    expect(
      screen.getByText("La descripción es obligatoria")
    ).toBeVisible();
    expect(tipo).toHaveClass("border-red-400");
    expect(descripcion).toHaveClass("border-red-400");
    expect(registrarAveriaMock).not.toHaveBeenCalled();
  });
});
