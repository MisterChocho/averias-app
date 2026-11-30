import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarValoracionMock,
  renderFormularioValoracion,
} from "./helpers/formulario-test-utils";

describe("HU05 Valoración del cliente", () => {
  it("CP-04", async () => {
    const user = userEvent.setup();
    renderFormularioValoracion();

    await user.click(screen.getByRole("button", { name: "Guardar valoración" }));

    expect(
      screen.getByText(
        "Elige un puntaje del 1 al 5 o «El cliente no desea valorar»."
      )
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Sí, guardar" })
    ).toBeNull();
    expect(registrarValoracionMock).not.toHaveBeenCalled();
  });
});
