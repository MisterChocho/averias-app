import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaIdGuia,
  guiaDiagnostico,
} from "./fixtures/guia-diagnostico";
import { renderPaginaGuia } from "./helpers/guia-test-utils";

describe("Bloqueo de guía en otros estados.", () => {
  it("CP-02", async () => {
    const estadosNoAdmitidos = ["Resuelta", "No resuelta"];

    for (const estado of estadosNoAdmitidos) {
      const { unmount } = await renderPaginaGuia({
        averiaId: averiaIdGuia,
        respuesta: {
          ok: false,
          error: `La guía solo se habilita para averías en estado «Reportada» (estado actual: ${estado}).`,
        },
      });

      expect(
        screen.getByText(
          `La guía solo se habilita para averías en estado «Reportada» (estado actual: ${estado}).`
        )
      ).toBeVisible();
      expect(
        screen.queryByRole("heading", { name: guiaDiagnostico.titulo })
      ).toBeNull();
      unmount();
    }
  });
});
