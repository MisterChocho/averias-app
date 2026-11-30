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
  it("CP-07", async () => {
    const user = userEvent.setup();
    renderFormularioValoracion();
    registrarValoracionMock.mockResolvedValue({
      ok: true,
      ...valoracionGuardada,
    });
    await user.click(
      screen.getByRole("checkbox", {
        name: "El cliente no desea valorar",
      })
    );
    for (const puntaje of ["1", "2", "3", "4", "5"]) {
      expect(screen.getByRole("button", { name: puntaje })).toBeDisabled();
    }

    await user.click(screen.getByRole("button", { name: "Guardar valoración" }));
    await user.click(await screen.findByRole("button", { name: "Sí, guardar" }));

    expect(registrarValoracionMock).toHaveBeenCalledWith({
      averiaId: averiaIdValoracion,
      puntaje: 0,
      noDesea: true,
      comentario: "",
    });
  });
});
