import { useEffect, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import ClientesLista from "@/app/agente/clientes/ClientesLista";
import AgenteClientes from "@/app/agente/clientes/page";
import { listarClientes } from "@/app/agente/clientes/actions";
import { clientesDePrueba } from "./fixtures/clientes";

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

function PaginaClientesConRefresh() {
  const [version, setVersion] = useState(0);
  const [contenido, setContenido] = useState(null);

  routerMocks.refresh.mockImplementation(() => {
    setVersion((actual) => actual + 1);
  });

  useEffect(() => {
    let activa = true;

    AgenteClientes().then((pagina) => {
      if (activa) setContenido(pagina);
    });

    return () => {
      activa = false;
    };
  }, [version]);

  return contenido ?? <p>Cargando clientes...</p>;
}

describe("CP-09: Error al cargar la lista de clientes", () => {
  let consoleError;

  beforeEach(() => {
    requireRol.mockResolvedValue(undefined);
    routerMocks.refresh.mockReset();
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("informa del error y reintentar vuelve a consultar y muestra la lista", async () => {
    const user = userEvent.setup();
    const respuestas = [
      {
        data: null,
        error: { code: "NETWORK_ERROR", message: "connection failed" },
      },
      { data: clientesDePrueba, error: null },
    ];
    const order = vi.fn();
    for (const respuesta of respuestas) {
      order.mockResolvedValueOnce(respuesta);
    }

    const select = vi.fn(() => ({ order }));
    const from = vi.fn(() => ({ select }));
    createClient.mockResolvedValue({ from });

    render(<PaginaClientesConRefresh />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo cargar la lista de clientes. Intenta nuevamente."
    );
    const retryButton = screen.getByRole("button", { name: "Reintentar" });
    expect(retryButton).toBeVisible();

    await user.click(retryButton);

    expect(await screen.findByText(clientesDePrueba[0].nombre_completo)).toBeVisible();
    expect(createClient).toHaveBeenCalledTimes(2);
    expect(from).toHaveBeenCalledTimes(2);
    expect(select).toHaveBeenCalledTimes(2);
    expect(order).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("devuelve un error recuperable ante una falla de Supabase", async () => {
    const error = { code: "NETWORK_ERROR", message: "connection failed" };
    const order = vi.fn().mockResolvedValue({ data: null, error });
    const select = vi.fn(() => ({ order }));
    const from = vi.fn(() => ({ select }));
    createClient.mockResolvedValue({ from });

    await expect(listarClientes()).resolves.toEqual({
      ok: false,
      error: "No se pudo cargar la lista de clientes. Intenta nuevamente.",
      reintentar: true,
    });
    expect(consoleError).toHaveBeenCalledWith(
      "[clientes]",
      error.code,
      error.message
    );
  });
});
