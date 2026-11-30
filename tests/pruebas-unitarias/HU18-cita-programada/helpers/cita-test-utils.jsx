import { render } from "@testing-library/react";
import { vi } from "vitest";
import ClienteCita from "@/app/cliente/mis-ordenes/[id]/page";
import { ID_ORDEN } from "../fixtures/cita";

export const MENSAJE_ERROR_CARGA =
  "No se pudo cargar tu cita. Intenta nuevamente.";

export function prepararSupabaseCita(createClient, { orden = null, error = null } = {}) {
  const consultas = [];
  const query = {};
  const maybeSingle = vi.fn(async () => ({
    data: error ? null : orden,
    error,
  }));
  const eq = vi.fn((columna, valor) => {
    consultas.push({ columna, valor });
    return query;
  });
  const select = vi.fn(() => query);
  const from = vi.fn((tabla) => {
    if (tabla !== "ordenes") {
      throw new Error(`Tabla inesperada en HU18: ${tabla}`);
    }
    return query;
  });

  query.select = select;
  query.eq = eq;
  query.maybeSingle = maybeSingle;

  const supabase = { from };
  createClient.mockResolvedValue(supabase);

  return { supabase, from, select, eq, maybeSingle, consultas };
}

export async function renderCita(createClient, { id = ID_ORDEN, ...opciones } = {}) {
  const supabase = prepararSupabaseCita(createClient, opciones);
  const resultado = await ClienteCita({ params: Promise.resolve({ id }) });
  const vista = render(resultado);

  return { ...supabase, ...vista };
}
