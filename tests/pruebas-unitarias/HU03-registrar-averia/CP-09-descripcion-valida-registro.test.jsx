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

describe("CP-09: Se registra correctamente una descripción válida.", () => {
  it("solicita confirmación y envía la descripción válida al registrar", async () => {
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
    await user.type(screen.getByLabelText(/Descripción/), "El equipo no enciende");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));
    await user.click(await screen.findByRole("button", { name: /Sí, registrar/ }));

    expect(registrarAveriaMock).toHaveBeenCalledWith({
      clienteId: clientesRegistro[0].id,
      tipoId: "1",
      descripcion: "El equipo no enciende",
    });
    expect(await screen.findByText("AV-000101")).toBeVisible();
    expect(screen.getByText(/registrada correctamente/)).toBeVisible();
  });
});
