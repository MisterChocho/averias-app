import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaEnDiagnostico,
  guiaDiagnostico,
} from "./fixtures/guia-diagnostico";
import {
  iniciarGuiaMock,
  renderGuia,
} from "./helpers/guia-test-utils";

describe("Reanudación desde último paso registrado.", () => {
  it("CP-15", () => {
    renderGuia({
      averia: { ...averiaEnDiagnostico, ultimoPaso: 3 },
      guia: guiaDiagnostico,
    });

    expect(screen.getByText("Paso 3 de 4")).toBeVisible();
    expect(
      screen.getByText(guiaDiagnostico.pasos[2].instruccion)
    ).toBeVisible();
    expect(
      screen.getByText("Retomando desde el último paso registrado.")
    ).toBeVisible();
    expect(iniciarGuiaMock).not.toHaveBeenCalled();
  });
});
