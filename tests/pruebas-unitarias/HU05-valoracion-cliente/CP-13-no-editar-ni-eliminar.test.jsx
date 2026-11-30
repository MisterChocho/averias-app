import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderFormularioValoracion } from "./helpers/formulario-test-utils";

describe("HU05 Valoración del cliente", () => {
  it("CP-13", () => {
    renderFormularioValoracion({
      existente: {
        puntaje: 4,
        no_desea: false,
        comentario: "Atención clara",
        fecha: "2026-03-10T14:00:00.000Z",
      },
    });

    expect(
      screen.getByText("Esta avería ya tiene una valoración registrada")
    ).toBeVisible();
    expect(
      screen.getByText("Puntaje: 4 de 5. Comentario: Atención clara")
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Guardar valoración" })
    ).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Eliminar" })).toBeNull();
  });
});
