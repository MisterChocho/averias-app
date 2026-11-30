import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  buscarDuplicadaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-21: No se muestra alerta cuando otro cliente tiene una avería abierta del mismo tipo.", () => {
  it("no muestra alerta para el cliente seleccionado si otro cliente tiene el tipo abierto", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[1].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");

    expect(buscarDuplicadaMock).toHaveBeenLastCalledWith(
      clientesRegistro[1].id,
      "1"
    );
    expect(
      screen.queryByText("Posible avería duplicada")
    ).not.toBeInTheDocument();
  });
});
