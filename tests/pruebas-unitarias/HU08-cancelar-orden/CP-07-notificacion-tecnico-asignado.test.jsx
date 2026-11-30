import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  ordenAsignada,
  ordenPendiente,
} from "./fixtures/orden";
import { renderCancelarOrdenes } from "./helpers/formulario-test-utils";

describe("HU08 Cancelar orden", () => {
  it("CP-07", async () => {
    const user = userEvent.setup();
    const vistaAsignada = renderCancelarOrdenes([ordenAsignada]);

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.getByText(
        `Se notificará la cancelación al técnico ${ordenAsignada.tecnico.nombre_completo}.`
      )
    ).toBeVisible();
    vistaAsignada.unmount();

    renderCancelarOrdenes([ordenPendiente]);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.queryByText(/Se notificará la cancelación al técnico/)
    ).not.toBeInTheDocument();
  });
});
