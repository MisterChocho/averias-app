import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { buscarClienteMock, renderBusqueda } from "./helpers/ui-test-utils";

describe("CP-17: Teléfono inexistente", () => {
  it("informa que no se encontró un teléfono sin coincidencias", async () => {
    const user = userEvent.setup();
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      "999999999"
    );

    expect(await screen.findByText("Cliente no encontrado")).toBeVisible();
    expect(buscarClienteMock).not.toHaveBeenCalled();
  });
});
