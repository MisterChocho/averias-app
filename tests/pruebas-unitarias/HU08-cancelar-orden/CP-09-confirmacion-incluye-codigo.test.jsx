import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, expect, it } from "vitest";
import { ordenPendiente } from "./fixtures/orden";
import {
  cancelarOrdenMock,
  renderCancelarOrdenes,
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

describe("HU08 Cancelar orden", () => {
  it("CP-09", async () => {
    const user = userEvent.setup();
    const formulario = renderCancelarOrdenes([ordenPendiente]);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    const dialogo = screen.getByRole("dialog", {
      name: `Cancelar la orden ${ordenPendiente.codigo}`,
    });
    await user.type(
      within(dialogo).getByPlaceholderText(/El cliente informa/),
      "Orden duplicada"
    );
    await user.click(
      within(dialogo).getByRole("button", { name: "Sí, cancelar orden" })
    );

    await waitFor(() => {
      expect(cancelarOrdenMock).toHaveBeenCalled();
      expect(routerPushMock).toHaveBeenCalledWith(
        `/agente/ordenes?cancelada=${ordenPendiente.codigo}`
      );
    });
    formulario.unmount();

    datosMock.listarOrdenes.mockResolvedValue({ ok: true, ordenes: [] });
    datosMock.listarAveriasSinOrden.mockResolvedValue({
      ok: true,
      averias: [],
    });
    const pagina = await AgenteOrdenes({
      searchParams: Promise.resolve({ cancelada: ordenPendiente.codigo }),
    });
    render(pagina);

    expect(screen.getByText(ordenPendiente.codigo)).toBeVisible();
    expect(screen.getByText(ordenPendiente.codigo).parentElement).toHaveTextContent(
      `Orden ${ordenPendiente.codigo} cancelada correctamente.`
    );
  });
});
