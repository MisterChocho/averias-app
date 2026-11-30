import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarAtencionMock,
  renderFormularioAtencion,
} from "./helpers/formulario-test-utils";

describe("HU13 Registrar atención", () => {
  it("CP-10", async () => {
    const user = userEvent.setup();
    renderFormularioAtencion();
    await user.type(screen.getByLabelText(/Diagnóstico/), "cable dañado");
    await user.type(
      screen.getByLabelText(/Solución aplicada/),
      "cambio de cable"
    );
    await user.click(
      screen.getByRole("button", { name: "Registrar atención" })
    );
    await user.click(screen.getByRole("button", { name: "Revisar datos" }));

    expect(
      screen.getByRole("button", { name: "Registrar atención" })
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Sí, registrar" })
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Diagnóstico/)).toHaveValue("cable dañado");
    expect(screen.getByLabelText(/Solución aplicada/)).toHaveValue(
      "cambio de cable"
    );
    expect(registrarAtencionMock).not.toHaveBeenCalled();
  });
});
