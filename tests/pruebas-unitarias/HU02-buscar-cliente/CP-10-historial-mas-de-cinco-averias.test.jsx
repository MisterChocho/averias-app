import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import BuscarCliente from "@/app/agente/clientes/buscar/BuscarCliente";
import { seisAveriasRecientes } from "./fixtures/averias";
import { clienteJoseDetalle, clientesHU02 } from "./fixtures/clientes";
import { configurarSupabaseBuscar } from "./helpers/mock-supabase-buscar";

const routerMocks = vi.hoisted(() => ({
  refresh: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: routerMocks.refresh }),
}));

describe("CP-10: Historial con más de cinco averías", () => {
  beforeEach(() => {
    requireRol.mockResolvedValue(undefined);
  });

  it("solicita y muestra solo las cinco averías más recientes", async () => {
    const user = userEvent.setup();
    const consulta = configurarSupabaseBuscar(createClient, {
      clientes: [clienteJoseDetalle],
      averias: seisAveriasRecientes,
    });

    render(
      <BuscarCliente
        resultado={{ ok: true, clientes: clientesHU02, vacio: false }}
      />
    );
    await user.type(
      screen.getByRole("textbox", { name: /Nombre, DNI\/RUC/ }),
      clienteJoseDetalle.documento
    );

    expect(await screen.findByText("Últimas 5 averías")).toBeVisible();
    expect(consulta.limitAverias).toHaveBeenCalledWith(5);
    expect(consulta.orderAverias).toHaveBeenCalledWith("fecha_registro", {
      ascending: false,
    });

    const filas = screen.getAllByRole("row");
    expect(filas).toHaveLength(6);
    for (const averia of seisAveriasRecientes.slice(0, 5)) {
      expect(screen.getByText(averia.codigo)).toBeVisible();
    }
    expect(screen.queryByText(seisAveriasRecientes[5].codigo)).not.toBeInTheDocument();
  });
});
