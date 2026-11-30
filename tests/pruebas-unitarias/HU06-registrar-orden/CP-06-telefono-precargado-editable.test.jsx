import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clienteOrden } from "./fixtures/orden";
import { renderFormularioOrden } from "./helpers/formulario-test-utils";

describe("HU06 Registrar orden de avería", () => {
  it("CP-06", async () => {
    const user = userEvent.setup();
    renderFormularioOrden();

    const telefono = screen.getByDisplayValue(clienteOrden.telefono);
    expect(telefono).toHaveValue(clienteOrden.telefono);
    await user.clear(telefono);
    await user.type(telefono, "998765432");

    expect(telefono).toHaveValue("998765432");
  });
});
