import { render } from "@testing-library/react";
import { vi } from "vitest";
import { ordenHu07 } from "../fixtures/orden";

const accionesMock = vi.hoisted(() => ({
  modificarOrden: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/agente/ordenes/modificar/actions", () => ({
  modificarOrden: accionesMock.modificarOrden,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: accionesMock.push,
    refresh: accionesMock.refresh,
  }),
}));

import FormularioModificar from "@/app/agente/ordenes/modificar/FormularioModificar";

export const modificarOrdenMock = accionesMock.modificarOrden;
export const routerPushMock = accionesMock.push;
export const routerRefreshMock = accionesMock.refresh;

export function renderFormularioModificar({ orden = ordenHu07 } = {}) {
  modificarOrdenMock.mockReset().mockResolvedValue({
    ok: true,
    codigo: orden.codigo,
  });
  routerPushMock.mockReset();
  routerRefreshMock.mockReset();

  return render(<FormularioModificar orden={orden} />);
}
