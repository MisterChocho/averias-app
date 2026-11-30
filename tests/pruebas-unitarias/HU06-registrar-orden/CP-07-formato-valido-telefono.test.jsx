import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarOrdenMock,
  renderFormularioOrden,
} from "./helpers/formulario-test-utils";

describe("HU06 Registrar orden de avería", () => {
  it("CP-07", async () => {
    const user = userEvent.setup();
    const primera = renderFormularioOrden();
    expect(screen.getByDisplayValue("912345678")).toHaveValue("912345678");

    await user.click(screen.getByRole("button", { name: "Registrar orden" }));
    expect(
      await screen.findByRole("button", { name: "Sí, registrar" })
    ).toBeVisible();
    expect(registrarOrdenMock).not.toHaveBeenCalled();
    primera.unmount();

    renderFormularioOrden();
    const telefono = screen.getByDisplayValue("912345678");
    await user.clear(telefono);
    await user.type(telefono, "812345678");
    await user.click(screen.getByRole("button", { name: "Registrar orden" }));

    expect(
      screen.getByText("El teléfono debe tener 9 dígitos y empezar con 9.")
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Sí, registrar" })
    ).toBeNull();
    expect(registrarOrdenMock).not.toHaveBeenCalled();
  });
});
