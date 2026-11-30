import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tecnicoTrujillo, zonasCobertura } from "./fixtures/zonas";
import {
  guardarZonasMock,
  renderEditorZonas,
} from "./helpers/editor-test-utils";

describe("Asignación de zonas de cobertura", () => {
  it("CP-04", async () => {
    const user = userEvent.setup();
    renderEditorZonas({ tecnicos: [tecnicoTrujillo] });
    const zona = screen.getByRole("button", {
      name: zonasCobertura[0].nombre,
    });

    await user.click(zona);
    expect(zona).toHaveAttribute("aria-pressed", "false");
    const guardar = screen.getByRole("button", { name: "Guardar zonas" });
    expect(guardar).toBeEnabled();
    await user.click(guardar);

    expect(screen.getByText("Asigna al menos una zona.")).toBeVisible();
    expect(guardarZonasMock).not.toHaveBeenCalled();
  });
});
