import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import { renderFormularioModificar } from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-04", () => {
    const { container } = renderFormularioModificar();

    expect(screen.getByText(ordenHu07.codigo)).toBeVisible();
    expect(screen.getByText(ordenHu07.cliente)).toBeVisible();
    expect(screen.getByText(`${ordenHu07.averia} · ${ordenHu07.tipo}`)).toBeVisible();
    expect(screen.getByText(ordenHu07.descripcion)).toBeVisible();
    expect(screen.getByText("Pendiente")).toBeVisible();

    expect(screen.getByDisplayValue(ordenHu07.direccion)).toBeEnabled();
    expect(screen.getByDisplayValue(ordenHu07.telefono)).toBeEnabled();
    expect(container.querySelector("#fecha")).toBeEnabled();
    expect(container.querySelector("#franja")).toBeEnabled();
    expect(container.querySelectorAll("input, select, textarea")).toHaveLength(4);
  });
});
