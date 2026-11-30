import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  averiaIdOrden,
} from "./fixtures/orden";
import {
  registrarOrdenMock,
  renderFormularioOrden,
  routerPushMock,
} from "./helpers/formulario-test-utils";

const consultasMock = vi.hoisted(() => ({
  listarOrdenes: vi.fn(),
  listarAveriasSinOrden: vi.fn(),
}));

vi.mock("@/app/agente/ordenes/datos", () => ({
  listarOrdenes: consultasMock.listarOrdenes,
  listarAveriasSinOrden: consultasMock.listarAveriasSinOrden,
}));

import AgenteOrdenes from "@/app/agente/ordenes/page";

describe("HU06 Registrar orden de avería", () => {
  it("CP-11", async () => {
    const user = userEvent.setup();
    const formulario = renderFormularioOrden();
    registrarOrdenMock.mockResolvedValue({
      ok: true,
      codigo: "OR-000611",
      mensaje: "Orden OR-000611 registrada correctamente.",
    });

    await user.click(screen.getByRole("button", { name: "Registrar orden" }));
    await user.click(await screen.findByRole("button", { name: "Sí, registrar" }));

    expect(registrarOrdenMock).toHaveBeenCalledWith({
      averiaId: averiaIdOrden,
      direccion: "Av. Los Olivos 123",
      telefono: "912345678",
      horario: "",
      fecha: "",
      franja: "",
    });
    expect(routerPushMock).toHaveBeenCalledWith(
      "/agente/ordenes?registrada=OR-000611"
    );
    formulario.unmount();

    consultasMock.listarOrdenes.mockResolvedValue({
      ok: true,
      ordenes: [],
    });
    consultasMock.listarAveriasSinOrden.mockResolvedValue({
      ok: true,
      averias: [],
    });
    const pagina = await AgenteOrdenes({
      searchParams: Promise.resolve({ registrada: "OR-000611" }),
    });
    render(pagina);

    expect(screen.getByText("OR-000611")).toBeVisible();
    expect(screen.getByText(/registrada correctamente/)).toBeVisible();
  });
});
