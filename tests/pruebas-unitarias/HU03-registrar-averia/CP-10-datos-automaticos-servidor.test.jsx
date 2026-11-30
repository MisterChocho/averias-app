import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderFormularioAveria } from "./helpers/formulario-test-utils";

describe("CP-10: Código, fecha, hora y agente se generan automáticamente.", () => {
  it("informa que código, fecha, hora y agente se registran automáticamente", () => {
    renderFormularioAveria();

    expect(screen.getByText("Código, fecha y hora")).toBeVisible();
    expect(screen.getByText("Se generan al guardar")).toBeVisible();
    expect(screen.getByText("Agente")).toBeVisible();
    expect(
      screen.getAllByText("Se registra automáticamente")
    ).toHaveLength(2);
  });
});
