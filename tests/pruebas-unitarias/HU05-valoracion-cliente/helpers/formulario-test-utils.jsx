import { render } from "@testing-library/react";
import { vi } from "vitest";
import { averiaValoracion } from "../fixtures/valoracion";

const accionesMock = vi.hoisted(() => ({
  cargarParaValoracion: vi.fn(),
  registrarValoracion: vi.fn(),
}));

vi.mock("@/app/agente/averias/valoracion/actions", () => ({
  cargarParaValoracion: accionesMock.cargarParaValoracion,
  registrarValoracion: accionesMock.registrarValoracion,
}));

import FormularioValoracion from "@/app/agente/averias/valoracion/FormularioValoracion";

export const cargarParaValoracionMock = accionesMock.cargarParaValoracion;
export const registrarValoracionMock = accionesMock.registrarValoracion;

export function renderFormularioValoracion({
  averia = averiaValoracion,
  existente = null,
} = {}) {
  cargarParaValoracionMock.mockReset();
  registrarValoracionMock.mockReset();

  return render(
    <FormularioValoracion averia={averia} existente={existente} />
  );
}
