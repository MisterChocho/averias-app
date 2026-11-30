import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import {
  modificarOrdenMock,
  renderFormularioModificar,
} from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-05", async () => {
    const user = userEvent.setup();
    renderFormularioModificar();

    const direccion = screen.getByDisplayValue(ordenHu07.direccion);
    await user.clear(direccion);
    await user.type(direccion, "Jr. Nueva dirección 456");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(modificarOrdenMock).toHaveBeenCalledWith({
        ordenId: ordenHu07.id,
        direccion: "Jr. Nueva dirección 456",
        telefono: ordenHu07.telefono,
        fechaVisita: "",
        franja: "",
      });
    });
  });
});
