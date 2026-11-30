import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";
import { buscarCliente } from "@/app/agente/clientes/actions";
import { clienteJoseDetalle } from "./fixtures/clientes";
import { configurarSupabaseBuscar } from "./helpers/mock-supabase-buscar";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: vi.fn(),
}));

describe("CP-05: Buscar utilizando un solo dato", () => {
  beforeEach(() => {
    requireRol.mockResolvedValue(undefined);
  });

  it("busca con un solo término e incluye documento, código y teléfono en la consulta", async () => {
    const consulta = configurarSupabaseBuscar(createClient, {
      clientes: [clienteJoseDetalle],
    });

    const resultado = await buscarCliente("  CLI-00001  ");

    expect(requireRol).toHaveBeenCalledWith("agente");
    expect(consulta.orClientes).toHaveBeenCalledWith(
      "codigo.ilike.%CLI-00001%,documento.ilike.%CLI-00001%,telefono.ilike.%CLI-00001%"
    );
    expect(consulta.limitClientes).toHaveBeenCalledWith(1);
    expect(resultado.ok).toBe(true);
    expect(resultado.cliente).toMatchObject(clienteJoseDetalle);
  });
});
