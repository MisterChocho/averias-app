import { render } from "@testing-library/react";
import { vi } from "vitest";
import {
  averiaEnDiagnostico,
  guiaDiagnostico,
} from "../fixtures/guia-diagnostico";

const accionesMock = vi.hoisted(() => ({
  cargarGuia: vi.fn(),
  iniciarGuia: vi.fn(),
  guardarPaso: vi.fn(),
  finalizarGuia: vi.fn(),
  derivarATecnico: vi.fn(),
}));

vi.mock("@/app/agente/averias/guia/actions", () => ({
  cargarGuia: accionesMock.cargarGuia,
  iniciarGuia: accionesMock.iniciarGuia,
  guardarPaso: accionesMock.guardarPaso,
  finalizarGuia: accionesMock.finalizarGuia,
  derivarATecnico: accionesMock.derivarATecnico,
}));

import GuiaDiagnostico from "@/app/agente/averias/guia/GuiaDiagnostico";
import GuiaDiagnosticoPage from "@/app/agente/averias/guia/page";

export const cargarGuiaMock = accionesMock.cargarGuia;
export const iniciarGuiaMock = accionesMock.iniciarGuia;
export const guardarPasoMock = accionesMock.guardarPaso;
export const finalizarGuiaMock = accionesMock.finalizarGuia;
export const derivarATecnicoMock = accionesMock.derivarATecnico;

function resetearAcciones() {
  cargarGuiaMock.mockReset();
  iniciarGuiaMock.mockReset();
  iniciarGuiaMock.mockResolvedValue({ ok: true, estado: "En diagnóstico" });
  guardarPasoMock.mockReset();
  guardarPasoMock.mockResolvedValue({ ok: true, ultimoPaso: 1 });
  finalizarGuiaMock.mockReset();
  finalizarGuiaMock.mockResolvedValue({
    ok: true,
    resultado: "No resuelta",
    tiempoSeg: 0,
    redirigirA: null,
  });
  derivarATecnicoMock.mockReset();
  derivarATecnicoMock.mockResolvedValue({
    ok: true,
    estado: "No resuelta",
  });
}

export function renderGuia({
  averia = averiaEnDiagnostico,
  guia = guiaDiagnostico,
} = {}) {
  resetearAcciones();
  return render(<GuiaDiagnostico averia={averia} guia={guia} />);
}

export async function renderPaginaGuia({ averiaId, respuesta }) {
  resetearAcciones();
  cargarGuiaMock.mockResolvedValue(respuesta);
  const pagina = await GuiaDiagnosticoPage({
    searchParams: Promise.resolve({ averia: averiaId }),
  });
  return render(pagina);
}
