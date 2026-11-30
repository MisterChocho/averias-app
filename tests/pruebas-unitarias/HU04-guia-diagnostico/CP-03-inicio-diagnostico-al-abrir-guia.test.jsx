import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  averiaIdGuia,
  averiaReportada,
  guiaDiagnostico,
} from "./fixtures/guia-diagnostico";
import {
  iniciarGuiaMock,
  renderGuia,
} from "./helpers/guia-test-utils";

describe("Inicio de diagnóstico al abrir guía.", () => {
  it("CP-03", async () => {
    renderGuia({ averia: averiaReportada, guia: guiaDiagnostico });

    expect(
      screen.getByRole("heading", { name: guiaDiagnostico.titulo })
    ).toBeVisible();
    await waitFor(() => {
      expect(iniciarGuiaMock).toHaveBeenCalledTimes(1);
      expect(iniciarGuiaMock).toHaveBeenCalledWith(averiaIdGuia);
    });
  });
});
