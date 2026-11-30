import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tecnicoDiana } from "./fixtures/capacidad";
import {
  guardarCapacidadMock,
  renderFilaCapacidad,
} from "./helpers/fila-test-utils";

describe("HU Gestión de capacidad de técnicos", () => {
  it("CP-02", async () => {
    const user = userEvent.setup();
    renderFilaCapacidad(tecnicoDiana);
    guardarCapacidadMock.mockResolvedValue({
      ok: true,
      nombre: tecnicoDiana.nombre,
      limite: 5,
      superaLimite: false,
    });
    const campo = screen.getByRole("spinbutton", {
      name: `Límite de órdenes de ${tecnicoDiana.nombre}`,
    });

    await user.clear(campo);
    await user.type(campo, "5");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => {
      expect(guardarCapacidadMock).toHaveBeenCalledWith({
        tecnicoId: tecnicoDiana.id,
        limite: 5,
      });
    });
    expect(campo).toHaveValue(5);
  });
});
