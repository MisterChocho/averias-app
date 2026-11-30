import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaIdGuia,
  averiaReportada,
} from "./fixtures/guia-diagnostico";
import { renderPaginaGuia } from "./helpers/guia-test-utils";

describe("Exclusión de guías inactivas.", () => {
  it("CP-05", async () => {
    await renderPaginaGuia({
      averiaId: averiaIdGuia,
      respuesta: {
        ok: true,
        averia: averiaReportada,
        guia: null,
      },
    });

    expect(
      screen.getByText("No hay guía disponible para este tipo de avería")
    ).toBeVisible();
    expect(
      screen.queryByText("Compruebe que el equipo esté encendido.")
    ).toBeNull();
  });
});
