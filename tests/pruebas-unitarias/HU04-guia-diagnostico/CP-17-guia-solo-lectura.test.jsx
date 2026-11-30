import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaEnDiagnostico,
  guiaDiagnostico,
} from "./fixtures/guia-diagnostico";
import { renderGuia } from "./helpers/guia-test-utils";

describe("Validación de guía en modo solo lectura.", () => {
  it("CP-17", () => {
    const { container } = renderGuia({
      averia: averiaEnDiagnostico,
      guia: guiaDiagnostico,
    });

    expect(
      screen.getByText(guiaDiagnostico.pasos[0].instruccion)
    ).toBeVisible();
    expect(
      container.querySelector("input, textarea, select, [contenteditable='true']")
    ).toBeNull();
  });
});
