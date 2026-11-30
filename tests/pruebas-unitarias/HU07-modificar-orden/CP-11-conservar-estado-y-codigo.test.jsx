import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import {
  modificarOrdenMock,
  renderFormularioModificar,
} from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-11", async () => {
    const user = userEvent.setup();
    const ordenAsignada = { ...ordenHu07, estado: "Asignada" };
    renderFormularioModificar({ orden: ordenAsignada });

    const direccion = screen.getByDisplayValue(ordenAsignada.direccion);
    await user.clear(direccion);
    await user.type(direccion, "Jr. Nueva dirección 456");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(modificarOrdenMock).toHaveBeenCalledWith({
        ordenId: ordenAsignada.id,
        direccion: "Jr. Nueva dirección 456",
        telefono: ordenAsignada.telefono,
        fechaVisita: "",
        franja: "",
      });
    });
    expect(screen.getByText(ordenAsignada.codigo)).toBeVisible();
    expect(screen.getByText("Asignada")).toBeVisible();
  });
});
