import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaEnDiagnostico,
  averiaIdGuia,
  guiaDiagnostico,
} from "./fixtures/guia-diagnostico";
import {
  guardarPasoMock,
  renderGuia,
} from "./helpers/guia-test-utils";

describe("Navegación secuencial de un paso por vez.", () => {
  it("CP-07", async () => {
    const user = userEvent.setup();
    renderGuia({
      averia: { ...averiaEnDiagnostico, ultimoPaso: 2 },
      guia: guiaDiagnostico,
    });

    expect(
      screen.getByText(guiaDiagnostico.pasos[1].instruccion)
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Siguiente paso/ }));

    expect(
      screen.getByText(guiaDiagnostico.pasos[2].instruccion)
    ).toBeVisible();
    expect(
      screen.queryByText(guiaDiagnostico.pasos[3].instruccion)
    ).toBeNull();
    expect(
      screen.getByRole("progressbar", { name: "Paso de diagnóstico" })
    ).toHaveAttribute("aria-valuenow", "3");
    await waitFor(() => {
      expect(guardarPasoMock).toHaveBeenCalledWith(averiaIdGuia, 3);
    });
  });
});
