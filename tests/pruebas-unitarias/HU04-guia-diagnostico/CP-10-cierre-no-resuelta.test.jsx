import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaEnDiagnostico,
  averiaIdGuia,
} from "./fixtures/guia-diagnostico";
import {
  finalizarGuiaMock,
  renderGuia,
} from "./helpers/guia-test-utils";

describe("Cierre con resultado No resuelta.", () => {
  it("CP-10", async () => {
    const user = userEvent.setup();
    renderGuia({ averia: averiaEnDiagnostico });
    finalizarGuiaMock.mockResolvedValue({
      ok: true,
      resultado: "No resuelta",
      tiempoSeg: 90,
      redirigirA: null,
    });

    await user.click(screen.getByRole("button", { name: "No resuelta" }));

    expect(
      await screen.findByText(/La avería no se resolvió/)
    ).toBeVisible();
    expect(
      within(screen.getByRole("status")).getByText(averiaEnDiagnostico.codigo)
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Generar orden para técnico" })
    ).toHaveAttribute("href", `/agente/ordenes/nueva?averia=${averiaIdGuia}`);
    await waitFor(() => {
      expect(finalizarGuiaMock).toHaveBeenCalledWith(
        averiaIdGuia,
        "No resuelta"
      );
    });
  });
});
