import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarTecnicoMock,
  renderFormularioTecnico,
} from "./helpers/formulario-test-utils";

describe("HU09 Gestión de técnicos", () => {
  it("CP-04", async () => {
    const user = userEvent.setup();
    renderFormularioTecnico();

    await user.type(screen.getByLabelText(/Nombre completo/), "Luis Pérez Soto");
    await user.type(screen.getByLabelText(/DNI/), "7012345");
    await user.type(screen.getByLabelText(/Teléfono de contacto/), "98765");
    await user.type(screen.getByLabelText(/Correo institucional/), "luis.perez.example.test");
    await user.click(screen.getByRole("button", { name: "Registrar técnico" }));

    expect(screen.getByText("El DNI debe tener 8 dígitos.")).toBeVisible();
    expect(
      screen.getByText("El teléfono debe tener 9 dígitos y empezar con 9.")
    ).toBeVisible();
    expect(screen.getByText("Ingresa un correo válido.")).toBeVisible();
    expect(registrarTecnicoMock).not.toHaveBeenCalled();
  });
});
