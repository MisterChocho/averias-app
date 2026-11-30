import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { buscarClienteMock, renderBusqueda } from "./helpers/ui-test-utils";

describe("CP-06: Intentar buscar con el campo vacío", () => {
  it("muestra el aviso y no consulta el detalle si se busca sin ingresar datos", async () => {
    const user = userEvent.setup();
    renderBusqueda();

    await user.click(screen.getByRole("button", { name: "Buscar" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Ingresa un dato: nombre, DNI/RUC o teléfono."
    );
    expect(buscarClienteMock).not.toHaveBeenCalled();
  });
});
