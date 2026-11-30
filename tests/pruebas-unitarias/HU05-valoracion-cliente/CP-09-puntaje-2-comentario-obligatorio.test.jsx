import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarValoracionMock,
  renderFormularioValoracion,
} from "./helpers/formulario-test-utils";

describe("HU05 Valoración del cliente", () => {
  it("CP-09", async () => {
    const user = userEvent.setup();
    renderFormularioValoracion();

    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "Guardar valoración" }));

    expect(
      screen.getByText("El comentario es obligatorio cuando el puntaje es 1 o 2.")
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Sí, guardar" })
    ).toBeNull();
    expect(registrarValoracionMock).not.toHaveBeenCalled();
  });
});
