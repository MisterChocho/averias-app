import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaEnDiagnostico,
  averiaIdGuia,
  guiaDiagnostico,
} from "./fixtures/guia-diagnostico";
import { renderPaginaGuia } from "./helpers/guia-test-utils";

describe("Correspondencia de guía según tipo.", () => {
  it("CP-04", async () => {
    await renderPaginaGuia({
      averiaId: averiaIdGuia,
      respuesta: {
        ok: true,
        averia: averiaEnDiagnostico,
        guia: guiaDiagnostico,
      },
    });

    expect(screen.getByText(averiaEnDiagnostico.tipo)).toBeVisible();
    expect(
      screen.getByRole("heading", { name: guiaDiagnostico.titulo })
    ).toBeVisible();
    expect(
      screen.getByText(guiaDiagnostico.pasos[0].instruccion)
    ).toBeVisible();
  });
});
