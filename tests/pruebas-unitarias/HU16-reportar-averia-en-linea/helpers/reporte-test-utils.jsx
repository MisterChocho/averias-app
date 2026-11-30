import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import ClienteReportar from "@/app/cliente/reportar/page";

export const MENSAJE_ERROR_CARGA =
  "No se pudieron cargar los tipos de avería. Intenta nuevamente.";

export function prepararSupabaseReporte(
  createClient,
  {
    tipos = [],
    errorTipos = null,
    averia = null,
    errorRegistro = null,
  } = {}
) {
  const consultas = [];
  const llamadasRpc = [];
  const query = {};
  const order = vi.fn(async () => ({
    data: errorTipos ? null : tipos,
    error: errorTipos,
  }));
  const eq = vi.fn((columna, valor) => {
    consultas.push({ columna, valor });
    return query;
  });
  const select = vi.fn(() => query);
  const from = vi.fn((tabla) => {
    if (tabla !== "tipos_averia") {
      throw new Error(`Tabla inesperada en HU16: ${tabla}`);
    }
    return query;
  });
  const rpc = vi.fn(async (nombre, parametros) => {
    if (nombre !== "registrar_averia_cliente") {
      throw new Error(`RPC inesperado en HU16: ${nombre}`);
    }
    llamadasRpc.push({ nombre, parametros });
    return {
      data: errorRegistro ? null : averia,
      error: errorRegistro,
    };
  });

  query.select = select;
  query.eq = eq;
  query.order = order;

  const supabase = { from, rpc };
  createClient.mockResolvedValue(supabase);

  return { supabase, from, rpc, llamadasRpc, consultas };
}

export async function renderReportar(createClient, opciones) {
  const supabase = prepararSupabaseReporte(createClient, opciones);
  const resultado = await ClienteReportar();
  const vista = render(resultado);

  return {
    ...supabase,
    ...vista,
    usuario: userEvent.setup(),
  };
}
