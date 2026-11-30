import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarTecnicoMock,
  renderFormularioTecnico,
} from "./helpers/formulario-test-utils";

const campos = [
  {
    etiqueta: "Nombre completo",
    error: "El nombre completo es obligatorio.",
  },
  { etiqueta: "DNI", error: "El DNI es obligatorio." },
  {
    etiqueta: "Teléfono de contacto",
    error: "El teléfono de contacto es obligatorio.",
  },
  {
    etiqueta: "Correo institucional",
    error: "El correo institucional es obligatorio.",
  },
];

const valoresValidos = {
  "Nombre completo": "Luis Pérez Soto",
  DNI: "70123456",
  "Teléfono de contacto": "987654321",
  "Correo institucional": "luis.perez@example.test",
};

describe("HU09 Gestión de técnicos", () => {
  it("CP-03", async () => {
    for (const campoVacio of campos) {
      const user = userEvent.setup();
      const vista = renderFormularioTecnico();

      for (const campo of campos) {
        if (campo.etiqueta !== campoVacio.etiqueta) {
          await user.type(
            screen.getByLabelText(new RegExp(campo.etiqueta)),
            valoresValidos[campo.etiqueta]
          );
        }
      }

      await user.click(screen.getByRole("button", { name: "Registrar técnico" }));
      expect(screen.getByText(campoVacio.error)).toBeVisible();
      expect(registrarTecnicoMock).not.toHaveBeenCalled();
      vista.unmount();
    }
  });
});
