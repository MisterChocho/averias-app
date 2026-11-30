import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaIdGuia,
  averiaReportada,
  guiaDiagnostico,
} from "./fixtures/guia-diagnostico";
import {
  iniciarGuiaMock,
  renderPaginaGuia,
} from "./helpers/guia-test-utils";

describe("Habilitación de guía en avería Reportada.", () => {
  it("CP-01", async () => {
    await renderPaginaGuia({
      averiaId: averiaIdGuia,
      respuesta: {
        ok: true,
        averia: averiaReportada,
        guia: guiaDiagnostico,
      },
    });

    expect(
      screen.getByRole("heading", { name: guiaDiagnostico.titulo })
    ).toBeVisible();
    await waitFor(() => {
      expect(iniciarGuiaMock).toHaveBeenCalledWith(averiaIdGuia);
    });
  });
});
