import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { clientesRegistro } from "./fixtures/registro-averia";
import {
  buscarDuplicadaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-20: No se muestra alerta cuando la avería anterior está resuelta.", () => {
  it("no muestra alerta cuando la consulta no encuentra una avería abierta", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");

    expect(buscarDuplicadaMock).toHaveBeenLastCalledWith(
      clientesRegistro[0].id,
      "1"
    );
    expect(
      screen.queryByText("Posible avería duplicada")
    ).not.toBeInTheDocument();
  });
});
