import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenAsignada, ordenPendiente } from "./fixtures/orden";
import {
  cancelarOrdenMock,
  renderCancelarOrdenes,
  routerPushMock,
} from "./helpers/formulario-test-utils";

describe("HU08 Cancelar orden", () => {
  it("CP-01", async () => {
    const user = userEvent.setup();
    renderCancelarOrdenes([ordenPendiente, ordenAsignada]);
    const botonesCancelar = screen.getAllByRole("button", {
      name: "Cancelar",
      exact: true,
    });

    await user.click(botonesCancelar[0]);
    const dialogoPendiente = screen.getByRole("dialog", {
      name: `Cancelar la orden ${ordenPendiente.codigo}`,
    });
    await user.type(
      within(dialogoPendiente).getByPlaceholderText(/El cliente informa/),
      "Cliente ya no requiere el servicio"
    );
    await user.click(
      within(dialogoPendiente).getByRole("button", {
        name: "Sí, cancelar orden",
      })
    );

    await waitFor(() => {
      expect(cancelarOrdenMock).toHaveBeenCalledWith({
        ordenId: ordenPendiente.id,
        motivo: "Cliente ya no requiere el servicio",
      });
    });

    await user.click(screen.getAllByRole("button", {
      name: "Cancelar",
      exact: true,
    })[1]);
    const dialogoAsignada = screen.getByRole("dialog", {
      name: `Cancelar la orden ${ordenAsignada.codigo}`,
    });
    await user.type(
      within(dialogoAsignada).getByPlaceholderText(/El cliente informa/),
      "Servicio duplicado"
    );
    await user.click(
      within(dialogoAsignada).getByRole("button", {
        name: "Sí, cancelar orden",
      })
    );

    await waitFor(() => {
      expect(cancelarOrdenMock).toHaveBeenCalledTimes(2);
      expect(cancelarOrdenMock).toHaveBeenLastCalledWith({
        ordenId: ordenAsignada.id,
        motivo: "Servicio duplicado",
      });
    });
    expect(routerPushMock).toHaveBeenLastCalledWith(
      `/agente/ordenes?cancelada=${ordenAsignada.codigo}`
    );
  });
});
