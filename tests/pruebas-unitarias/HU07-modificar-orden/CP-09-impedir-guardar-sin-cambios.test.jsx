import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  modificarOrdenMock,
  renderFormularioModificar,
} from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-09", () => {
    const { container } = renderFormularioModificar();
    const boton = screen.getByRole("button", { name: "Guardar cambios" });

    expect(boton).toBeDisabled();
    fireEvent.submit(container.querySelector("form"));

    expect(
      screen.getByText("No hay cambios para guardar. Modifica al menos un dato.")
    ).toBeVisible();
    expect(modificarOrdenMock).not.toHaveBeenCalled();
  });
});
