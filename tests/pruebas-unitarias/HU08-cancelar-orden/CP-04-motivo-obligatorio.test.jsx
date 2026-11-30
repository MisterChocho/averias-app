import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenPendiente } from "./fixtures/orden";
import {
  cancelarOrdenMock,
  renderCancelarOrdenes,
} from "./helpers/formulario-test-utils";

describe("HU08 Cancelar orden", () => {
  it("CP-04", async () => {
    const user = userEvent.setup();
    renderCancelarOrdenes([ordenPendiente]);

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    const dialogo = screen.getByRole("dialog", {
      name: `Cancelar la orden ${ordenPendiente.codigo}`,
    });
    const motivo = within(dialogo).getByPlaceholderText(/El cliente informa/);
    const confirmar = within(dialogo).getByRole("button", {
      name: "Sí, cancelar orden",
    });

    await user.click(confirmar);
    expect(
      within(dialogo).getByText("El motivo de la cancelación es obligatorio.")
    ).toBeVisible();
    expect(cancelarOrdenMock).not.toHaveBeenCalled();

    await user.type(motivo, "   ");
    await user.click(confirmar);
    expect(
      within(dialogo).getByText("El motivo de la cancelación es obligatorio.")
    ).toBeVisible();
    expect(cancelarOrdenMock).not.toHaveBeenCalled();
  });
});
