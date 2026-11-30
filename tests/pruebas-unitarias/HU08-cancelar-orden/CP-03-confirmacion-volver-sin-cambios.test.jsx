import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenPendiente } from "./fixtures/orden";
import {
  cancelarOrdenMock,
  renderCancelarOrdenes,
} from "./helpers/formulario-test-utils";

describe("HU08 Cancelar orden", () => {
  it("CP-03", async () => {
    const user = userEvent.setup();
    renderCancelarOrdenes([ordenPendiente]);

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    let dialogo = screen.getByRole("dialog", {
      name: `Cancelar la orden ${ordenPendiente.codigo}`,
    });
    expect(within(dialogo).getByText("Pendiente")).toBeVisible();
    await user.click(within(dialogo).getByRole("button", { name: "Volver" }));

    expect(dialogo).not.toHaveAttribute("open");
    expect(cancelarOrdenMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    dialogo = screen.getByRole("dialog", {
      name: `Cancelar la orden ${ordenPendiente.codigo}`,
    });
    expect(within(dialogo).getByText("Pendiente")).toBeVisible();
    expect(cancelarOrdenMock).not.toHaveBeenCalled();
  });
});
