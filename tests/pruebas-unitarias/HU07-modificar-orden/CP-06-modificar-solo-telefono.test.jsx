import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import {
  modificarOrdenMock,
  renderFormularioModificar,
} from "./helpers/formulario-test-utils";

describe("HU07 Modificar orden", () => {
  it("CP-06", async () => {
    const user = userEvent.setup();
    renderFormularioModificar();

    const telefono = screen.getByDisplayValue(ordenHu07.telefono);
    await user.clear(telefono);
    await user.type(telefono, "987654321");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(modificarOrdenMock).toHaveBeenCalledWith({
        ordenId: ordenHu07.id,
        direccion: ordenHu07.direccion,
        telefono: "987654321",
        fechaVisita: "",
        franja: "",
      });
    });
  });
});
