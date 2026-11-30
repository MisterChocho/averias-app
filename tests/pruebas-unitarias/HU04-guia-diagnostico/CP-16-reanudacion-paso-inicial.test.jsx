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

describe("Reanudación tras interrupción en paso inicial.", () => {
  it("CP-16", () => {
    renderGuia({
      averia: { ...averiaEnDiagnostico, ultimoPaso: 0 },
      guia: guiaDiagnostico,
    });

    expect(screen.getByText("Paso 1 de 4")).toBeVisible();
    expect(
      screen.getByText(guiaDiagnostico.pasos[0].instruccion)
    ).toBeVisible();
    expect(
      screen.queryByText("Retomando desde el último paso registrado.")
    ).toBeNull();
    expect(iniciarGuiaMock).not.toHaveBeenCalled();
  });
});
