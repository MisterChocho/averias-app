import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { respuestaRegistro, tecnicoAlternativo } from "./fixtures/tecnico";
import {
  listarTecnicosMock,
  registrarTecnicoMock,
  renderFormularioTecnico,
  routerRefreshMock,
} from "./helpers/formulario-test-utils";

describe("HU09 Gestión de técnicos", () => {
  it("CP-06", async () => {
    const user = userEvent.setup();
    const formulario = renderFormularioTecnico();
    registrarTecnicoMock.mockResolvedValue({
      ok: true,
      tecnico: respuestaRegistro(tecnicoAlternativo),
    });

    await user.type(screen.getByLabelText(/Nombre completo/), tecnicoAlternativo.nombre_completo);
    await user.type(screen.getByLabelText(/DNI/), tecnicoAlternativo.dni);
    await user.type(screen.getByLabelText(/Teléfono de contacto/), tecnicoAlternativo.telefono);
    await user.type(screen.getByLabelText(/Correo institucional/), tecnicoAlternativo.correo);
    await user.click(screen.getByRole("button", { name: "Registrar técnico" }));

    await waitFor(() => {
      expect(registrarTecnicoMock).toHaveBeenCalledWith({
        nombre: tecnicoAlternativo.nombre_completo,
        dni: "70123457",
        telefono: tecnicoAlternativo.telefono,
        correo: tecnicoAlternativo.correo,
      });
      expect(routerRefreshMock).toHaveBeenCalledOnce();
    });
    formulario.unmount();

    listarTecnicosMock.mockResolvedValue({
      ok: true,
      tecnicos: [tecnicoAlternativo],
      resumen: { total: 1, activos: 1, inactivos: 0 },
    });
    const { default: GerenteTecnicos } = await import("@/app/gerente/tecnicos/page");
    const pagina = await GerenteTecnicos();
    render(pagina);

    const fila = screen.getByText("70123457").closest("tr");
    expect(fila).toHaveTextContent(tecnicoAlternativo.nombre_completo);
    expect(within(fila).getByText("Activo")).toBeVisible();
  });
});
