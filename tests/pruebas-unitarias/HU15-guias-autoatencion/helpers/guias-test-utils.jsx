import { render } from "@testing-library/react";
import { vi } from "vitest";
import ClienteAutoatencion from "@/app/cliente/autoatencion/page";

export const MENSAJE_ERROR_CARGA =
  "No se pudieron cargar las guías. Intenta nuevamente.";

export function prepararSupabaseGuias(
  createClient,
  { guias = [], error = null } = {}
) {
  const consultas = [];
  const order = vi.fn(async () => ({
    data: error ? null : guias,
    error,
  }));
  const query = {};
  const eq = vi.fn((columna, valor) => {
    consultas.push({ columna, valor });
    return query;
  });
  const select = vi.fn(() => query);
  const from = vi.fn((tabla) => {
    if (tabla !== "guias") {
      throw new Error(`Tabla inesperada en HU15: ${tabla}`);
    }
    return query;
  });

  query.select = select;
  query.eq = eq;
  query.order = order;

  const supabase = { from };
  createClient.mockResolvedValue(supabase);

  return { supabase, from, select, eq, order, consultas };
}

export async function renderGuias(createClient, opciones) {
  const supabase = prepararSupabaseGuias(createClient, opciones);
  const resultado = await ClienteAutoatencion();
  const vista = render(resultado);
  return { ...supabase, ...vista };
}
