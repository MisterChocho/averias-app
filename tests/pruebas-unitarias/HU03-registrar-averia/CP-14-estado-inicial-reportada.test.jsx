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

describe("CP-14: La avería comienza con estado «Reportada».", () => {
  it("muestra la avería como Reportada al recibir el resultado del registro", async () => {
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
    await user.type(screen.getByLabelText(/Descripción/), "Falla simple");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));
    await user.click(await screen.findByRole("button", { name: /Sí, registrar/ }));

    expect(await screen.findByText("Reportada")).toBeVisible();
  });
});
