import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { tecnicoTrujillo } from "./fixtures/zonas";
import {
  guardarZonasMock,
  renderEditorZonas,
} from "./helpers/editor-test-utils";

describe("Asignación de zonas de cobertura", () => {
  it("CP-03", () => {
    renderEditorZonas({ tecnicos: [tecnicoTrujillo] });

    expect(
      screen.getByRole("button", { name: "Guardar zonas" })
    ).toBeDisabled();
    expect(guardarZonasMock).not.toHaveBeenCalled();
  });
});
