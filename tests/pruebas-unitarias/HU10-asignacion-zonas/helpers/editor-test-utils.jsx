import { render } from "@testing-library/react";
import { vi } from "vitest";
import { tecnicoSinZonas, zonasCobertura } from "../fixtures/zonas";

const accionesMock = vi.hoisted(() => ({
  guardarZonas: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/gerente/zonas/actions", () => ({
  guardarZonas: accionesMock.guardarZonas,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: accionesMock.refresh }),
}));

import EditorZonas from "@/app/gerente/zonas/EditorZonas";

export const guardarZonasMock = accionesMock.guardarZonas;
export const routerRefreshMock = accionesMock.refresh;

export function renderEditorZonas({
  tecnicos = [tecnicoSinZonas],
  zonas = zonasCobertura,
} = {}) {
  guardarZonasMock.mockReset();
  routerRefreshMock.mockReset();
  return render(<EditorZonas tecnicos={tecnicos} zonas={zonas} />);
}
