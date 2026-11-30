import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaEnDiagnostico,
  guiaInactiva,
} from "./fixtures/guia-diagnostico";
import { renderGuia } from "./helpers/guia-test-utils";

describe("Manejo de tipo de avería sin guía.", () => {
  it("CP-12", () => {
    renderGuia({
      averia: averiaEnDiagnostico,
      guia: guiaInactiva,
    });

    expect(
      screen.getByText("No hay guía disponible para este tipo de avería")
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Derivar a técnico" })
    ).toBeVisible();
    expect(
      screen.queryByText("Compruebe que el equipo esté encendido.")
    ).toBeNull();
  });
});
