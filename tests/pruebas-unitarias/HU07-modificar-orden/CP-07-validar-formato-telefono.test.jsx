import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import {
  modificarOrdenMock,
  renderFormularioModificar,
} from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-07", async () => {
    const user = userEvent.setup();
    renderFormularioModificar();

    const telefono = screen.getByDisplayValue(ordenHu07.telefono);
    await user.clear(telefono);
    await user.type(telefono, "98765432");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      screen.getByText("El teléfono debe tener 9 dígitos y empezar con 9.")
    ).toBeVisible();
    expect(modificarOrdenMock).not.toHaveBeenCalled();
  });
});
