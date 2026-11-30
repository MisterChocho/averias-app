import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-23: Al cancelar la confirmación no se registra la avería.", () => {
  it("permite revisar los datos y no registra al cancelar", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");
    await user.type(screen.getByLabelText(/Descripción/), "Falla cancelada");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));
    await user.click(await screen.findByRole("button", { name: "Revisar datos" }));

    expect(
      screen.queryByRole("button", { name: /Sí, registrar/ })
    ).not.toBeInTheDocument();
    expect(registrarAveriaMock).not.toHaveBeenCalled();
  });
});
