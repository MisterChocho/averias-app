import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaDuplicada,
  clientesRegistro,
} from "./fixtures/registro-averia";
import {
  buscarDuplicadaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-18: Se muestra una alerta cuando el mismo cliente tiene una avería abierta del mismo tipo.", () => {
  it("muestra alerta si el mismo cliente tiene abierta una avería del mismo tipo", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();
    buscarDuplicadaMock.mockResolvedValue({
      ok: true,
      duplicada: true,
      averia: averiaDuplicada,
    });

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "1");

    expect(await screen.findByText("Posible avería duplicada")).toBeVisible();
    expect(screen.getByText("AV-000050")).toBeVisible();
    expect(buscarDuplicadaMock).toHaveBeenLastCalledWith(
      clientesRegistro[0].id,
      "1"
    );
  });
});
