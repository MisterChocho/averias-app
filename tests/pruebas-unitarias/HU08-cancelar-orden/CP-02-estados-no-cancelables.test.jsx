import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ordenEnEstado } from "./fixtures/orden";
import {
  cancelarOrdenMock,
  renderCancelarOrdenes,
} from "./helpers/formulario-test-utils";

describe("HU08 Cancelar orden", () => {
  it.each(["En atención", "Cerrada", "Cancelada"])(
    "CP-02: oculta la acción cuando la orden está %s",
    (estado) => {
      renderCancelarOrdenes([ordenEnEstado(estado)]);
      expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
      expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
      expect(cancelarOrdenMock).not.toHaveBeenCalled();
    }
  );
});
