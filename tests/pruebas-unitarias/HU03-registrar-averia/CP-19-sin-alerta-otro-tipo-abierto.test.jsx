import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  buscarDuplicadaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-19: No se muestra alerta cuando el mismo cliente tiene una avería abierta de otro tipo.", () => {
  it("no muestra alerta si la avería abierta del cliente es de otro tipo", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "2");

    expect(buscarDuplicadaMock).toHaveBeenLastCalledWith(
      clientesRegistro[0].id,
      "2"
    );
    expect(
      screen.queryByText("Posible avería duplicada")
    ).not.toBeInTheDocument();
  });
});
