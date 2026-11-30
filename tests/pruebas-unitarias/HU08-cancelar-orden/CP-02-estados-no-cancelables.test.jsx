import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenEnEstado } from "./fixtures/orden";
import {
  cancelarOrdenMock,
  renderCancelarOrdenes,
} from "./helpers/formulario-test-utils";

describe("HU08 Cancelar orden", () => {
  it("CP-02", async () => {
    const user = userEvent.setup();
    const mensaje = "Esta orden no puede cancelarse en su estado actual.";

    for (const estado of ["En atención", "Cerrada"]) {
      const vista = renderCancelarOrdenes([ordenEnEstado(estado)]);
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(screen.getByText(mensaje)).toBeVisible();
      expect(cancelarOrdenMock).not.toHaveBeenCalled();
      vista.unmount();
    }

    renderCancelarOrdenes([ordenEnEstado("Cancelada")]);
    expect(screen.getByText(mensaje)).toBeVisible();
    expect(cancelarOrdenMock).not.toHaveBeenCalled();
  });
});
