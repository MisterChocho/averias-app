import { render } from "@testing-library/react";
import { vi } from "vitest";

const accionesMock = vi.hoisted(() => ({
  cancelarOrden: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/agente/ordenes/actions", () => ({
  cancelarOrden: accionesMock.cancelarOrden,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: accionesMock.push,
    refresh: accionesMock.refresh,
  }),
}));

import CancelarOrden from "@/app/agente/ordenes/CancelarOrden";

export const cancelarOrdenMock = accionesMock.cancelarOrden;
export const routerPushMock = accionesMock.push;
export const routerRefreshMock = accionesMock.refresh;

// JSDOM lacks native dialog open/close methods.
Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
  configurable: true,
  value() {
    this.setAttribute("open", "");
  },
});
Object.defineProperty(HTMLDialogElement.prototype, "close", {
  configurable: true,
  value() {
    this.removeAttribute("open");
  },
});

export function renderCancelarOrdenes(ordenes) {
  cancelarOrdenMock.mockReset().mockImplementation(async ({ ordenId }) => ({
    ok: true,
    codigo: ordenes.find((orden) => orden.id === ordenId)?.codigo,
  }));
  routerPushMock.mockReset();
  routerRefreshMock.mockReset();

  return render(
    <>
      {ordenes.map((orden) => (
        <CancelarOrden key={orden.id} orden={orden} />
      ))}
    </>
  );
}
