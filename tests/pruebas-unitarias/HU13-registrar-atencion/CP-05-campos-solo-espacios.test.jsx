import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarAtencionMock,
  renderFormularioAtencion,
} from "./helpers/formulario-test-utils";

describe("HU13 Registrar atención", () => {
  it("CP-05", async () => {
    const user = userEvent.setup();
    renderFormularioAtencion();

    await user.type(screen.getByLabelText(/Diagnóstico/), "   ");
    await user.type(screen.getByLabelText(/Solución aplicada/), "   ");
    await user.click(
      screen.getByRole("button", { name: "Registrar atención" })
    );

    expect(screen.getByText("El diagnóstico es obligatorio.")).toBeVisible();
    expect(screen.getByText("La solución aplicada es obligatoria.")).toBeVisible();
    expect(screen.getByLabelText(/Diagnóstico/).className).toContain("border-red-400");
    expect(screen.getByLabelText(/Solución aplicada/).className).toContain("border-red-400");
    expect(registrarAtencionMock).not.toHaveBeenCalled();
  });
});
