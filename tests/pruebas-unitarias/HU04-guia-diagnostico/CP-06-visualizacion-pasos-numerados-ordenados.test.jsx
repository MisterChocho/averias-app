import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { averiaEnDiagnostico, guiaDiagnostico } from "./fixtures/guia-diagnostico";
import { renderGuia } from "./helpers/guia-test-utils";

describe("Visualización de pasos numerados y ordenados.", () => {
  it("CP-06", () => {
    renderGuia({ averia: averiaEnDiagnostico, guia: guiaDiagnostico });

    expect(screen.getByText("1", { selector: "span" })).toBeVisible();
    expect(
      screen.getByText(guiaDiagnostico.pasos[0].instruccion)
    ).toBeVisible();
    expect(
      screen.getByRole("progressbar", { name: "Paso de diagnóstico" })
    ).toHaveAttribute("aria-valuenow", "1");
    expect(screen.getByText("Paso 1 de 4")).toBeVisible();
  });
});
