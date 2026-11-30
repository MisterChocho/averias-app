import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tecnicoRaul } from "./fixtures/capacidad";
import {
  filaCapacidad,
  guardarCapacidadMock,
  renderFilaCapacidad,
  routerRefreshMock,
} from "./helpers/fila-test-utils";

describe("HU Gestión de capacidad de técnicos", () => {
  it("CP-01", async () => {
    const user = userEvent.setup();
    const vista = renderFilaCapacidad(tecnicoRaul);
    guardarCapacidadMock.mockResolvedValue({
      ok: true,
      nombre: tecnicoRaul.nombre,
      limite: 3,
      superaLimite: false,
    });

    const medidor = screen.getByLabelText(
      `Capacidad de ${tecnicoRaul.nombre}`
    );
    expect(medidor).toHaveAttribute(
      "aria-valuetext",
      "1 de 2 órdenes activas"
    );
    await user.clear(
      screen.getByRole("spinbutton", {
        name: `Límite de órdenes de ${tecnicoRaul.nombre}`,
      })
    );
    await user.type(
      screen.getByRole("spinbutton", {
        name: `Límite de órdenes de ${tecnicoRaul.nombre}`,
      }),
      "3"
    );
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => {
      expect(guardarCapacidadMock).toHaveBeenCalledWith({
        tecnicoId: tecnicoRaul.id,
        limite: 3,
      });
    });
    expect(routerRefreshMock).toHaveBeenCalledOnce();
    vista.rerender(filaCapacidad({ ...tecnicoRaul, limite: 3 }));
    expect(screen.getByLabelText(`Capacidad de ${tecnicoRaul.nombre}`)).toHaveAttribute(
      "aria-valuetext",
      "1 de 3 órdenes activas"
    );
    expect(screen.getByText("1/3")).toBeVisible();
  });
});
