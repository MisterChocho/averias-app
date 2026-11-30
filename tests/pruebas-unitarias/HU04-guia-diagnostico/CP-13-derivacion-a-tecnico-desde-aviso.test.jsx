import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaEnDiagnostico,
  averiaIdGuia,
} from "./fixtures/guia-diagnostico";
import {
  derivarATecnicoMock,
  renderGuia,
} from "./helpers/guia-test-utils";

describe("Derivación a técnico desde aviso sin guía.", () => {
  it("CP-13", async () => {
    const user = userEvent.setup();
    renderGuia({ averia: averiaEnDiagnostico, guia: null });
    derivarATecnicoMock.mockResolvedValue({
      ok: true,
      estado: "No resuelta",
    });

    await user.click(screen.getByRole("button", { name: "Derivar a técnico" }));

    expect(
      within(screen.getByRole("status")).getByText(averiaEnDiagnostico.codigo)
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Generar orden para técnico" })
    ).toHaveAttribute("href", `/agente/ordenes/nueva?averia=${averiaIdGuia}`);
    await waitFor(() => {
      expect(derivarATecnicoMock).toHaveBeenCalledWith(averiaIdGuia);
    });
  });
});
