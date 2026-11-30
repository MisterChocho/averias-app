import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderFormularioAveria } from "./helpers/formulario-test-utils";

describe("CP-11: Los campos automáticos no son editables.", () => {
  it("no ofrece controles para cambiar código, fecha, hora ni agente", () => {
    const { container } = renderFormularioAveria();

    expect(container.querySelector('input[name="codigo"]')).toBeNull();
    expect(container.querySelector('input[name="fecha"]')).toBeNull();
    expect(container.querySelector('input[name="hora"]')).toBeNull();
    expect(container.querySelector('input[name="agente"]')).toBeNull();
    expect(screen.queryByLabelText(/Código|Fecha|Hora|Agente/)).toBeNull();
  });
});
