import { render } from "@testing-library/react";
import { vi } from "vitest";
import { datosOrden } from "../fixtures/orden";

const accionesMock = vi.hoisted(() => ({
  obtenerDatosParaOrden: vi.fn(),
  registrarOrden: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/agente/ordenes/actions", () => ({
  obtenerDatosParaOrden: accionesMock.obtenerDatosParaOrden,
  registrarOrden: accionesMock.registrarOrden,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: accionesMock.push,
    refresh: accionesMock.refresh,
  }),
}));

import FormularioOrden from "@/app/agente/ordenes/nueva/FormularioOrden";

export const obtenerDatosParaOrdenMock = accionesMock.obtenerDatosParaOrden;
export const registrarOrdenMock = accionesMock.registrarOrden;
export const routerPushMock = accionesMock.push;
export const routerRefreshMock = accionesMock.refresh;

export function renderFormularioOrden({ datos = datosOrden } = {}) {
  obtenerDatosParaOrdenMock.mockReset();
  registrarOrdenMock.mockReset();
  routerPushMock.mockReset();
  routerRefreshMock.mockReset();

  return render(<FormularioOrden datos={datos} />);
}
