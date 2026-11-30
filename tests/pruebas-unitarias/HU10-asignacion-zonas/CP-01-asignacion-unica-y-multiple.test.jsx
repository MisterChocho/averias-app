import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  tecnicoSinZonas,
  zonasCobertura,
} from "./fixtures/zonas";
import {
  guardarZonasMock,
  renderEditorZonas,
  routerRefreshMock,
} from "./helpers/editor-test-utils";

describe("Asignación de zonas de cobertura", () => {
  it("CP-01", async () => {
    const user = userEvent.setup();
    renderEditorZonas();
    guardarZonasMock.mockResolvedValue({
      ok: true,
      nombre: tecnicoSinZonas.nombre,
      cambio: true,
      fuera: 0,
    });

    const trujillo = screen.getByRole("button", {
      name: zonasCobertura[0].nombre,
    });
    await user.click(trujillo);
    expect(trujillo).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Guardar zonas" }));

    await waitFor(() => {
      expect(guardarZonasMock).toHaveBeenNthCalledWith(1, {
        tecnicoId: tecnicoSinZonas.id,
        zonaIds: [1],
      });
    });
    expect(routerRefreshMock).toHaveBeenCalledOnce();

    const victorLarco = screen.getByRole("button", {
      name: zonasCobertura[1].nombre,
    });
    await user.click(victorLarco);
    expect(victorLarco).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("2 zonas asignadas")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Guardar zonas" }));

    await waitFor(() => {
      expect(guardarZonasMock).toHaveBeenNthCalledWith(2, {
        tecnicoId: tecnicoSinZonas.id,
        zonaIds: [1, 2],
      });
    });
    expect(trujillo).toHaveAttribute("aria-pressed", "true");
  });
});
