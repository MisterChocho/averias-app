import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import {
  modificarOrdenMock,
  renderFormularioModificar,
} from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-08", async () => {
    const user = userEvent.setup();
    renderFormularioModificar();

    await user.clear(screen.getByDisplayValue(ordenHu07.direccion));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      screen.getByText("La dirección de atención es obligatoria.")
    ).toBeVisible();
    expect(modificarOrdenMock).not.toHaveBeenCalled();
  });
});
