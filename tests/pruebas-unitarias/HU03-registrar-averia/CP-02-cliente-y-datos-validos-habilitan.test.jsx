import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import { renderFormularioAveria } from "./helpers/formulario-test-utils";

describe("CP-02: Con cliente seleccionado y datos válidos, el botón se habilita.", () => {
  it("habilita Registrar cuando el formulario tiene cliente y datos", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");
    await user.type(screen.getByLabelText(/Descripción/), "No enciende");

    expect(
      screen.getByRole("button", { name: "Registrar avería" })
    ).toBeEnabled();
  });
});
