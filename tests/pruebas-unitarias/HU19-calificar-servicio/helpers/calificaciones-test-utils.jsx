import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import ClienteCalificaciones from "@/app/cliente/calificaciones/page";

export const MENSAJE_ERROR_CARGA =
  "No se pudieron cargar tus órdenes. Intenta nuevamente.";

export function prepararSupabaseCalificaciones(
  createClient,
  { ordenes = [], errorLista = null, errorCalificar = null } = {}
) {
  const consultas = [];
  const llamadasRpc = [];
  const query = {};
  const order = vi.fn(async () => ({
    data: errorLista ? null : ordenes,
    error: errorLista,
  }));
  const eq = vi.fn((columna, valor) => {
    consultas.push({ columna, valor });
    return query;
  });
  const select = vi.fn(() => query);
  const from = vi.fn((tabla) => {
    if (tabla !== "ordenes") {
      throw new Error(`Tabla inesperada en HU19: ${tabla}`);
    }
    return query;
  });
  const rpc = vi.fn(async (nombre, parametros) => {
    if (nombre !== "calificar_servicio") {
      throw new Error(`RPC inesperado en HU19: ${nombre}`);
    }
    llamadasRpc.push({ nombre, parametros });
    return { data: null, error: errorCalificar };
  });

  query.select = select;
  query.eq = eq;
  query.order = order;

  const supabase = { from, rpc };
  createClient.mockResolvedValue(supabase);

  return { supabase, from, rpc, consultas, llamadasRpc };
}

export async function renderCalificaciones(createClient, opciones) {
  const supabase = prepararSupabaseCalificaciones(createClient, opciones);
  const resultado = await ClienteCalificaciones();
  const vista = render(resultado);

  return {
    ...supabase,
    ...vista,
    usuario: userEvent.setup(),
  };
}
