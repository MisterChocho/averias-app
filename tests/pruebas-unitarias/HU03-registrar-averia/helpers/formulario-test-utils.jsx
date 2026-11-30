import { render } from "@testing-library/react";
import { vi } from "vitest";
import FormularioAveria from "@/app/agente/averias/FormularioAveria";
import {
  clientesRegistro,
  tiposAveriaRegistro,
} from "../fixtures/registro-averia";

const accionesMock = vi.hoisted(() => ({
  buscarDuplicada: vi.fn(),
  registrarAveria: vi.fn(),
}));

vi.mock("@/app/agente/averias/actions", () => ({
  buscarDuplicada: accionesMock.buscarDuplicada,
  registrarAveria: accionesMock.registrarAveria,
}));

export const buscarDuplicadaMock = accionesMock.buscarDuplicada;
export const registrarAveriaMock = accionesMock.registrarAveria;

export function renderFormularioAveria({
  clientes = clientesRegistro,
  tipos = tiposAveriaRegistro,
  clienteInicial = "",
} = {}) {
  buscarDuplicadaMock.mockReset();
  buscarDuplicadaMock.mockResolvedValue({
    ok: true,
    duplicada: false,
    averia: null,
  });
  registrarAveriaMock.mockReset();

  return render(
    <FormularioAveria
      clientes={clientes}
      tipos={tipos}
      clienteInicial={clienteInicial}
    />
  );
}
