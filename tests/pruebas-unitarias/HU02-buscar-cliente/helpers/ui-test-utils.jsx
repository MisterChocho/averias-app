import { render } from "@testing-library/react";
import { vi } from "vitest";
import { clientesHU02 } from "../fixtures/clientes";

const uiMocks = vi.hoisted(() => ({
  buscarCliente: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/agente/clientes/actions", () => ({
  buscarCliente: uiMocks.buscarCliente,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: uiMocks.refresh }),
}));

import BuscarCliente from "@/app/agente/clientes/buscar/BuscarCliente";

export const buscarClienteMock = uiMocks.buscarCliente;

export function configurarDetalleCliente(cliente, averias = []) {
  buscarClienteMock.mockResolvedValue({
    ok: true,
    vacio: false,
    cliente: { ...cliente, averias },
  });
}

export function renderBusqueda(clientes = clientesHU02) {
  return render(
    <BuscarCliente
      resultado={{ ok: true, clientes, vacio: clientes.length === 0 }}
    />
  );
}
