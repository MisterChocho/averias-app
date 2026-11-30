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

describe("Cierre con resultado Resuelta.", () => {
  it("CP-11", async () => {
    const user = userEvent.setup();
    renderGuia({ averia: averiaEnDiagnostico });
    finalizarGuiaMock.mockResolvedValue({
      ok: true,
      resultado: "Resuelta",
      tiempoSeg: 90,
      redirigirA: `/agente/averias/valoracion?averia=${averiaIdGuia}`,
    });

    await user.click(screen.getByRole("button", { name: "Resuelta" }));

    expect(
      await screen.findByText(/Avería resuelta por teléfono/)
    ).toBeVisible();
    expect(
      within(screen.getByRole("status")).getByText(averiaEnDiagnostico.codigo)
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Registrar valoración del cliente" })
    ).toHaveAttribute(
      "href",
      `/agente/averias/valoracion?averia=${averiaIdGuia}`
    );
    await waitFor(() => {
      expect(finalizarGuiaMock).toHaveBeenCalledWith(
        averiaIdGuia,
        "Resuelta"
      );
    });
  });
});
