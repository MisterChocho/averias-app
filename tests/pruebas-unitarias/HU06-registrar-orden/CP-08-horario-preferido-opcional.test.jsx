import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarOrdenMock,
  renderFormularioOrden,
} from "./helpers/formulario-test-utils";

describe("HU06 Registrar orden de avería", () => {
  it("CP-08", async () => {
    const user = userEvent.setup();
    renderFormularioOrden();

    expect(screen.getByPlaceholderText("Ej.: Mañanas de 9 a 12")).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Registrar orden" }));

    expect(
      await screen.findByRole("button", { name: "Sí, registrar" })
    ).toBeVisible();
    expect(registrarOrdenMock).not.toHaveBeenCalled();
  });
});
