import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderFormularioAveria } from "./helpers/formulario-test-utils";

describe("CP-06: No se permite introducir tipos mediante texto libre.", () => {
  it("presenta un selector y no un campo de texto para elegir el tipo", () => {
    const { container } = renderFormularioAveria();
    const selector = screen.getByRole("combobox", { name: /Tipo de avería/ });

    expect(selector.tagName).toBe("SELECT");
    expect(container.querySelector('input[id="tipo"]')).toBeNull();
    expect(
      screen.getByRole("option", { name: "Falla simple" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Daño de equipo" })
    ).toBeInTheDocument();
  });
});
