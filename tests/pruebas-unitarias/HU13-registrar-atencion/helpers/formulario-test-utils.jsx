import { render } from "@testing-library/react";
import { vi } from "vitest";
import { atencionAnterior, crearOrden } from "../fixtures/atencion";

const dependencias = vi.hoisted(() => ({
  registrarAtencion: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/tecnico/mis-ordenes/actions", () => ({
  registrarAtencion: dependencias.registrarAtencion,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: dependencias.push,
    refresh: dependencias.refresh,
  }),
}));

import FormularioAtencion from "@/app/tecnico/mis-ordenes/atencion/FormularioAtencion";

export const registrarAtencionMock = dependencias.registrarAtencion;
export const routerPushMock = dependencias.push;
export const routerRefreshMock = dependencias.refresh;

export function renderFormularioAtencion({
  orden = crearOrden(),
  atenciones = [atencionAnterior],
} = {}) {
  registrarAtencionMock.mockReset();
  routerPushMock.mockReset();
  routerRefreshMock.mockReset();
  return render(
    <FormularioAtencion orden={orden} atenciones={atenciones} />
  );
}
