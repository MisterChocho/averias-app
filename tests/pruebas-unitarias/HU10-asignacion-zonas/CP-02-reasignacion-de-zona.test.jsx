import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tecnicoTrujillo, zonasCobertura } from "./fixtures/zonas";
import {
  guardarZonasMock,
  renderEditorZonas,
} from "./helpers/editor-test-utils";

describe("Asignación de zonas de cobertura", () => {
  it("CP-02", async () => {
    const user = userEvent.setup();
    renderEditorZonas({ tecnicos: [tecnicoTrujillo] });
    guardarZonasMock.mockResolvedValue({
      ok: true,
      nombre: tecnicoTrujillo.nombre,
      cambio: true,
      fuera: 0,
    });

    const zonaAnterior = screen.getByRole("button", {
      name: zonasCobertura[0].nombre,
    });
    const zonaNueva = screen.getByRole("button", {
      name: zonasCobertura[2].nombre,
    });
    expect(zonaAnterior).toHaveAttribute("aria-pressed", "true");
    await user.click(zonaAnterior);
    await user.click(zonaNueva);
    expect(zonaAnterior).toHaveAttribute("aria-pressed", "false");
    expect(zonaNueva).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Guardar zonas" }));

    await waitFor(() => {
      expect(guardarZonasMock).toHaveBeenCalledWith({
        tecnicoId: tecnicoTrujillo.id,
        zonaIds: [3],
      });
    });
  });
});
