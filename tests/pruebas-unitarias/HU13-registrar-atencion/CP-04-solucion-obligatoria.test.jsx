import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarAtencionMock,
  renderFormularioAtencion,
} from "./helpers/formulario-test-utils";

describe("HU13 Registrar atención", () => {
  it("CP-04", async () => {
    const user = userEvent.setup();
    renderFormularioAtencion();

    await user.type(screen.getByLabelText(/Diagnóstico/), "cable dañado");
    await user.click(
      screen.getByRole("button", { name: "Registrar atención" })
    );

    const solucion = screen.getByLabelText(/Solución aplicada/);
    expect(screen.getByText("La solución aplicada es obligatoria.")).toBeVisible();
    expect(solucion.className).toContain("border-red-400");
    expect(registrarAtencionMock).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Sí, registrar" })
    ).not.toBeInTheDocument();
  });
});
