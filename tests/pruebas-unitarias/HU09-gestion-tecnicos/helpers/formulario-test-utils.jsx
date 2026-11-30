import { render } from "@testing-library/react";
import { vi } from "vitest";

const accionesMock = vi.hoisted(() => ({
  listarTecnicos: vi.fn(),
  registrarTecnico: vi.fn(),
  cambiarEstadoTecnico: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/gerente/tecnicos/actions", () => ({
  listarTecnicos: accionesMock.listarTecnicos,
  registrarTecnico: accionesMock.registrarTecnico,
  cambiarEstadoTecnico: accionesMock.cambiarEstadoTecnico,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: accionesMock.refresh }),
}));

import FormularioTecnico from "@/app/gerente/tecnicos/FormularioTecnico";

export const listarTecnicosMock = accionesMock.listarTecnicos;
export const registrarTecnicoMock = accionesMock.registrarTecnico;
export const routerRefreshMock = accionesMock.refresh;

export function renderFormularioTecnico() {
  listarTecnicosMock.mockReset();
  registrarTecnicoMock.mockReset();
  accionesMock.cambiarEstadoTecnico.mockReset();
  routerRefreshMock.mockReset();

  return render(<FormularioTecnico />);
}
