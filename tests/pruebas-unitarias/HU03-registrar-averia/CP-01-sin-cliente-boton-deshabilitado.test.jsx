import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderFormularioAveria } from "./helpers/formulario-test-utils";

describe("CP-01: Sin cliente seleccionado, el botón Registrar permanece deshabilitado.", () => {
  it("mantiene deshabilitado el botón Registrar", () => {
    renderFormularioAveria();

    expect(
      screen.getByRole("button", { name: "Registrar avería" })
    ).toBeDisabled();
  });
});
