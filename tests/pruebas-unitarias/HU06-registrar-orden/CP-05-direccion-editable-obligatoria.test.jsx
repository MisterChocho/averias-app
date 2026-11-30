import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { registrarOrdenMock, renderFormularioOrden } from "./helpers/formulario-test-utils";

describe("HU06 Registrar orden de avería", () => {
  it("CP-05", async () => {
    const user = userEvent.setup();
    renderFormularioOrden();

    const direccion = screen.getByDisplayValue("Av. Los Olivos 123");
    await user.clear(direccion);
    await user.type(direccion, "Jr. Nueva dirección 456");
    expect(direccion).toHaveValue("Jr. Nueva dirección 456");
    await user.clear(direccion);
    await user.click(screen.getByRole("button", { name: "Registrar orden" }));

    expect(direccion).toHaveValue("");
    expect(
      screen.getByText("La dirección de atención es obligatoria.")
    ).toBeVisible();
    expect(registrarOrdenMock).not.toHaveBeenCalled();
  });
});
