import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  averiaIdValoracion,
  valoracionGuardada,
} from "./fixtures/valoracion";
import {
  registrarValoracionMock,
  renderFormularioValoracion,
} from "./helpers/formulario-test-utils";

describe("HU05 Valoración del cliente", () => {
  it("CP-05", async () => {
    const user = userEvent.setup();
    const primera = renderFormularioValoracion();
    registrarValoracionMock.mockResolvedValue({
      ok: true,
      ...valoracionGuardada,
    });
    await user.click(screen.getByRole("button", { name: "5" }));
    await user.click(screen.getByRole("button", { name: "Guardar valoración" }));
    await user.click(await screen.findByRole("button", { name: "Sí, guardar" }));

    expect(registrarValoracionMock).toHaveBeenCalledWith({
      averiaId: averiaIdValoracion,
      puntaje: 5,
      noDesea: false,
      comentario: "",
    });
    expect(
      await screen.findByText("Valoración registrada correctamente")
    ).toBeVisible();
    primera.unmount();

    const segunda = renderFormularioValoracion();
    registrarValoracionMock.mockResolvedValue({
      ok: true,
      ...valoracionGuardada,
    });
    await user.click(screen.getByRole("button", { name: "1" }));
    await user.type(screen.getByRole("textbox"), "Atención deficiente");
    await user.click(screen.getByRole("button", { name: "Guardar valoración" }));
    await user.click(await screen.findByRole("button", { name: "Sí, guardar" }));

    expect(registrarValoracionMock).toHaveBeenCalledWith({
      averiaId: averiaIdValoracion,
      puntaje: 1,
      noDesea: false,
      comentario: "Atención deficiente",
    });
    expect(
      await screen.findByText("Valoración registrada correctamente")
    ).toBeVisible();
    segunda.unmount();
  });
});
