import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tecnicoLuis, respuestaRegistro } from "./fixtures/tecnico";
import {
  listarTecnicosMock,
  registrarTecnicoMock,
  renderFormularioTecnico,
  routerRefreshMock,
} from "./helpers/formulario-test-utils";

describe("HU09 Gestión de técnicos", () => {
  it("CP-02", async () => {
    const user = userEvent.setup();
    const formulario = renderFormularioTecnico();
    registrarTecnicoMock.mockResolvedValue({
      ok: true,
      tecnico: respuestaRegistro(tecnicoLuis),
    });

    await user.type(screen.getByLabelText(/Nombre completo/), tecnicoLuis.nombre_completo);
    await user.type(screen.getByLabelText(/DNI/), tecnicoLuis.dni);
    await user.type(screen.getByLabelText(/Teléfono de contacto/), tecnicoLuis.telefono);
    await user.type(screen.getByLabelText(/Correo institucional/), tecnicoLuis.correo);
    await user.click(screen.getByRole("button", { name: "Registrar técnico" }));

    await waitFor(() => {
      expect(registrarTecnicoMock).toHaveBeenCalledWith({
        nombre: tecnicoLuis.nombre_completo,
        dni: tecnicoLuis.dni,
        telefono: tecnicoLuis.telefono,
        correo: tecnicoLuis.correo,
      });
      expect(routerRefreshMock).toHaveBeenCalledOnce();
    });
    expect(
      screen.getByText(
        "Técnico Luis Pérez Soto registrado. Aún no tiene una cuenta de acceso vinculada a ese correo."
      )
    ).toBeVisible();
    formulario.unmount();

    listarTecnicosMock.mockResolvedValue({
      ok: true,
      tecnicos: [tecnicoLuis],
      resumen: { total: 1, activos: 1, inactivos: 0 },
    });
    const { default: GerenteTecnicos } = await import("@/app/gerente/tecnicos/page");
    const pagina = await GerenteTecnicos();
    render(pagina);

    const fila = screen.getByText(tecnicoLuis.dni).closest("tr");
    expect(fila).toHaveTextContent(tecnicoLuis.nombre_completo);
    expect(within(fila).getByText("Activo")).toBeVisible();
  });
});
