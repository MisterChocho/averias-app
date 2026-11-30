import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import {
  modificarOrdenMock,
  renderFormularioModificar,
} from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-10", async () => {
    const user = userEvent.setup();
    const { container } = renderFormularioModificar();
    const direccion = screen.getByDisplayValue(ordenHu07.direccion);

    await user.clear(direccion);
    await user.type(direccion, ordenHu07.direccion);

    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeDisabled();
    fireEvent.submit(container.querySelector("form"));

    expect(
      screen.getByText("No hay cambios para guardar. Modifica al menos un dato.")
    ).toBeVisible();
    expect(modificarOrdenMock).not.toHaveBeenCalled();
  });
});
