import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarValoracionMock,
  renderFormularioValoracion,
} from "./helpers/formulario-test-utils";

describe("HU05 Valoración del cliente", () => {
  it("CP-15", async () => {
    const user = userEvent.setup();
    renderFormularioValoracion();

    await user.click(screen.getByRole("button", { name: "4" }));
    await user.click(screen.getByRole("button", { name: "Guardar valoración" }));

    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === "P" &&
          element.textContent.includes(
            "¿Guardar la valoración de Cliente de prueba? Después no se podrá editar ni eliminar."
          )
      )
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Sí, guardar" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Revisar datos" })
    ).toBeVisible();
    expect(registrarValoracionMock).not.toHaveBeenCalled();
  });
});
