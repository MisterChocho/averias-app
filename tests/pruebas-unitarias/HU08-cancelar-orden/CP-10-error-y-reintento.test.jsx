import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenPendiente } from "./fixtures/orden";
import {
  cancelarOrdenMock,
  renderCancelarOrdenes,
  routerPushMock,
} from "./helpers/formulario-test-utils";

describe("HU08 Cancelar orden", () => {
  it("CP-10", async () => {
    const user = userEvent.setup();
    renderCancelarOrdenes([ordenPendiente]);
    cancelarOrdenMock
      .mockReset()
      .mockResolvedValueOnce({
        ok: false,
        error:
          "No fue posible completar la operación. La orden conserva su estado anterior.",
      })
      .mockResolvedValueOnce({ ok: true, codigo: ordenPendiente.codigo });

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    const dialogo = screen.getByRole("dialog", {
      name: `Cancelar la orden ${ordenPendiente.codigo}`,
    });
    await user.type(
      within(dialogo).getByPlaceholderText(/El cliente informa/),
      "Motivo corregido"
    );
    const confirmar = within(dialogo).getByRole("button", {
      name: "Sí, cancelar orden",
    });

    await user.click(confirmar);
    expect(
      await within(dialogo).findByText(
        "No fue posible completar la operación. La orden conserva su estado anterior."
      )
    ).toBeVisible();
    expect(within(dialogo).getByText("Pendiente")).toBeVisible();

    await user.click(confirmar);
    await waitFor(() => {
      expect(cancelarOrdenMock).toHaveBeenCalledTimes(2);
      expect(routerPushMock).toHaveBeenCalledWith(
        `/agente/ordenes?cancelada=${ordenPendiente.codigo}`
      );
    });
  });
});
