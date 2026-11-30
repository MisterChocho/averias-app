import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { buscarClienteMock, renderBusqueda } from "./helpers/ui-test-utils";

describe("CP-15: DNI inexistente", () => {
  it("informa que no se encontró un DNI sin coincidencias", async () => {
    const user = userEvent.setup();
    renderBusqueda();

    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      "00000000"
    );

    expect(await screen.findByText("Cliente no encontrado")).toBeVisible();
    expect(buscarClienteMock).not.toHaveBeenCalled();
  });
});
