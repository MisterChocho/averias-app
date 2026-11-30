import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaSimpleRegistrada,
  clientesRegistro,
} from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-24: Al confirmar se guarda la avería y se muestra el código generado.", () => {
  it("guarda al confirmar y muestra el código retornado", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();
    registrarAveriaMock.mockResolvedValue({
      ok: true,
      averia: averiaSimpleRegistrada,
    });

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");
    await user.type(screen.getByLabelText(/Descripción/), "Falla confirmada");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));
    await user.click(await screen.findByRole("button", { name: /Sí, registrar/ }));

    expect(registrarAveriaMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("AV-000101")).toBeVisible();
    expect(screen.getByText(/registrada correctamente/)).toBeVisible();
  });
});
