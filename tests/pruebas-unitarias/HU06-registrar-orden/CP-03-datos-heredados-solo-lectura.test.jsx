import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { averiaOrden, clienteOrden } from "./fixtures/orden";
import { renderFormularioOrden } from "./helpers/formulario-test-utils";

describe("HU06 Registrar orden de avería", () => {
  it("CP-03", () => {
    renderFormularioOrden();

    expect(screen.getAllByText(clienteOrden.nombre_completo)).toHaveLength(2);
    expect(screen.getByText(averiaOrden.codigo)).toBeVisible();
    expect(screen.getByText(averiaOrden.tipo)).toBeVisible();
    expect(screen.getByText(averiaOrden.descripcion)).toBeVisible();
    expect(screen.getByText(clienteOrden.documento)).toBeVisible();

    for (const datoHeredado of [
      averiaOrden.codigo,
      averiaOrden.tipo,
      averiaOrden.descripcion,
      clienteOrden.nombre_completo,
    ]) {
      expect(screen.queryByDisplayValue(datoHeredado)).toBeNull();
    }
  });
});
