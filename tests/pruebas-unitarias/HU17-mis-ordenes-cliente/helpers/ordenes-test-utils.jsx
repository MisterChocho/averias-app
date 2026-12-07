import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import ClienteMisOrdenes from "@/app/cliente/mis-ordenes/page";

export const MENSAJE_ERROR_CARGA =
  "No se pudieron cargar tus órdenes. Intenta nuevamente.";

export function prepararSupabaseOrdenes(
  createClient,
  {
    ordenes = [],
    errorLista = null,
    codigoCancelada = null,
    errorCancelacion = null,
  } = {}
) {
  const ordenamientos = [];
  const llamadasRpc = [];
  const query = {};
  const order = vi.fn(async (columna, opciones) => {
    ordenamientos.push({ columna, opciones });
    return {
      data: errorLista ? null : ordenes,
      error: errorLista,
    };
  });
  const select = vi.fn(() => query);
  // Averías por programar: ninguna en estos casos.
  const consultaAverias = {
    select: () => consultaAverias,
    in: () => consultaAverias,
    order: async () => ({ data: [], error: null }),
  };
  const from = vi.fn((tabla) => {
    if (tabla === "averias") return consultaAverias;
    if (tabla !== "ordenes") {
      throw new Error(`Tabla inesperada en HU17: ${tabla}`);
    }
    return query;
  });
  const rpc = vi.fn(async (nombre, parametros) => {
    if (nombre !== "cancelar_orden_cliente") {
      throw new Error(`RPC inesperado en HU17: ${nombre}`);
    }
    llamadasRpc.push({ nombre, parametros });
    return {
      data: errorCancelacion ? null : codigoCancelada,
      error: errorCancelacion,
    };
  });

  query.select = select;
  query.order = order;

  const supabase = { from, rpc };
  createClient.mockResolvedValue(supabase);

  return {
    supabase,
    from,
    select,
    order,
    rpc,
    llamadasRpc,
    ordenamientos,
  };
}

export async function renderMisOrdenes(createClient, opciones) {
  const supabase = prepararSupabaseOrdenes(createClient, opciones);
  const resultado = await ClienteMisOrdenes();
  const vista = render(resultado);

  return {
    ...supabase,
    ...vista,
    usuario: userEvent.setup(),
  };
}
