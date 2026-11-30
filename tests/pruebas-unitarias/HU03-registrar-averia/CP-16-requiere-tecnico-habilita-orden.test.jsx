import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaTecnicaRegistrada,
  clientesRegistro,
} from "./fixtures/registro-averia";
import {
  registrarAveriaMock,
  renderFormularioAveria,
} from "./helpers/formulario-test-utils";

describe("CP-16: Una falla que requiere técnico pasa a «No resuelta» y permite generar una orden.", () => {
  it("muestra el estado No resuelta y el acceso para generar una orden", async () => {
    const user = userEvent.setup();
    renderFormularioAveria();
    registrarAveriaMock.mockResolvedValue({
      ok: true,
      averia: averiaTecnicaRegistrada,
    });

    await user.selectOptions(
      screen.getByLabelText(/Cliente/),
      clientesRegistro[0].id
    );
    await user.selectOptions(screen.getByLabelText(/Tipo de avería/), "2");
    await user.type(screen.getByLabelText(/Descripción/), "Requiere revisión");
    await user.click(screen.getByRole("button", { name: "Registrar avería" }));
    await user.click(await screen.findByRole("button", { name: /Sí, registrar/ }));

    expect(await screen.findByText("No resuelta")).toBeVisible();
    expect(
      await screen.findByRole("link", { name: /Generar orden para técnico/ })
    ).toHaveAttribute("href", "/agente/ordenes/nueva?averia=averia-tecnica-id");
  });
});
