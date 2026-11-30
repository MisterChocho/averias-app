import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  registrarValoracionMock,
  renderFormularioValoracion,
} from "./helpers/formulario-test-utils";

describe("HU05 Valoración del cliente", () => {
  it("CP-16", async () => {
    const user = userEvent.setup();
    renderFormularioValoracion();

    await user.click(screen.getByRole("button", { name: "4" }));
    await user.type(screen.getByRole("textbox"), "Atención clara");
    await user.click(screen.getByRole("button", { name: "Guardar valoración" }));
    await user.click(screen.getByRole("button", { name: "Revisar datos" }));

    const textoConfirmacion = screen.getByText(
      (_, element) =>
        element?.tagName === "P" &&
        element.textContent.includes(
          "¿Guardar la valoración de Cliente de prueba? Después no se podrá editar ni eliminar."
        )
    );
    expect(textoConfirmacion.closest("[aria-hidden]")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    expect(screen.getByRole("button", { name: "4" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("textbox")).toHaveValue("Atención clara");
    expect(registrarValoracionMock).not.toHaveBeenCalled();
  });
});
