import { vi } from "vitest";

export function consultaSupabase(respuesta) {
  const consulta = {};
  for (const metodo of ["select", "eq"]) {
    consulta[metodo] = vi.fn().mockReturnValue(consulta);
  }
  consulta.maybeSingle = vi.fn().mockResolvedValue(respuesta);
  return consulta;
}

export function prepararSupabaseAtencion({
  tecnico,
  ordenes,
  rpc = vi.fn(),
}) {
  const respuestasOrden = Array.isArray(ordenes) ? [...ordenes] : [ordenes];
  const respuestasTecnico = Array.isArray(tecnico) ? [...tecnico] : [tecnico];
  const consultas = { tecnico: [], ordenes: [] };
  const supabase = {
    from: vi.fn((tabla) => {
      const resultado =
        tabla === "tecnicos" ? respuestasTecnico.shift() : respuestasOrden.shift();
      const consulta = consultaSupabase(resultado);
      consultas[tabla === "tecnicos" ? "tecnico" : "ordenes"].push(consulta);
      return consulta;
    }),
    rpc,
  };

  return { supabase, consultas };
}
