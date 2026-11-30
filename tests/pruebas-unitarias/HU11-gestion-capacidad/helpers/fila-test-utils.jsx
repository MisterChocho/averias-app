import { render } from "@testing-library/react";
import { vi } from "vitest";
import { tecnicoRaul } from "../fixtures/capacidad";

const dependencias = vi.hoisted(() => ({
  guardarCapacidad: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/gerente/capacidad/actions", () => ({
  guardarCapacidad: dependencias.guardarCapacidad,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: dependencias.refresh }),
}));

import FilaCapacidad from "@/app/gerente/capacidad/FilaCapacidad";

export const guardarCapacidadMock = dependencias.guardarCapacidad;
export const routerRefreshMock = dependencias.refresh;

export function renderFilaCapacidad(tecnico = tecnicoRaul) {
  guardarCapacidadMock.mockReset();
  routerRefreshMock.mockReset();
  return render(filaCapacidad(tecnico));
}

export function filaCapacidad(tecnico) {
  return (
    <table>
      <tbody>
        <FilaCapacidad tecnico={tecnico} minimo={1} maximo={10} />
      </tbody>
    </table>
  );
}
