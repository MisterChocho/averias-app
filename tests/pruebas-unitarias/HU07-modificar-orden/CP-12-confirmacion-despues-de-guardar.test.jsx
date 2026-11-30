import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, expect, it } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import {
  modificarOrdenMock,
  renderFormularioModificar,
  routerPushMock,
} from "./helpers/formulario-test-utils";

const datosMock = vi.hoisted(() => ({
  listarOrdenes: vi.fn(),
  listarAveriasSinOrden: vi.fn(),
}));

vi.mock("@/app/agente/ordenes/datos", () => ({
  listarOrdenes: datosMock.listarOrdenes,
  listarAveriasSinOrden: datosMock.listarAveriasSinOrden,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import AgenteOrdenes from "@/app/agente/ordenes/page";

describe("HU07 Modificar orden", () => {
  it("CP-12", async () => {
    const user = userEvent.setup();
    const codigo = ordenHu07.codigo;
    datosMock.listarOrdenes.mockResolvedValue({ ok: true, ordenes: [] });
    datosMock.listarAveriasSinOrden.mockResolvedValue({
      ok: true,
      averias: [],
    });

    const formulario = renderFormularioModificar();
    const direccion = screen.getByDisplayValue(ordenHu07.direccion);
    await user.clear(direccion);
    await user.type(direccion, "Jr. Nueva dirección 456");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => {
      expect(modificarOrdenMock).toHaveBeenCalled();
      expect(routerPushMock).toHaveBeenCalledWith(
        `/agente/ordenes?modificada=${codigo}`
      );
    });
    formulario.unmount();

    const pagina = await AgenteOrdenes({
      searchParams: Promise.resolve({ modificada: codigo }),
    });
    render(pagina);

    expect(screen.getByText(codigo)).toBeVisible();
    expect(screen.getByText(codigo).parentElement).toHaveTextContent(
      `Orden ${codigo} modificada correctamente.`
    );
  });
});
