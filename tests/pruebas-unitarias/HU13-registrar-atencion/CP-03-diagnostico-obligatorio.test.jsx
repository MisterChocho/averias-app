import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarAtencionMock,
  renderFormularioAtencion,
} from "./helpers/formulario-test-utils";

describe("HU13 Registrar atención", () => {
  it("CP-03", async () => {
    const user = userEvent.setup();
    renderFormularioAtencion();

    await user.type(
      screen.getByLabelText(/Solución aplicada/),
      "cambio de cable"
    );
    await user.click(
      screen.getByRole("button", { name: "Registrar atención" })
    );

    const diagnostico = screen.getByLabelText(/Diagnóstico/);
    expect(screen.getByText("El diagnóstico es obligatorio.")).toBeVisible();
    expect(diagnostico.className).toContain("border-red-400");
    expect(registrarAtencionMock).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Sí, registrar" })
    ).not.toBeInTheDocument();
  });
});
