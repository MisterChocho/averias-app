import { vi } from "vitest";

export function consultaSupabase(respuesta) {
  const consulta = {};
  for (const metodo of ["select", "eq", "in", "order"]) {
    consulta[metodo] = vi.fn().mockReturnValue(consulta);
  }
  consulta.maybeSingle = vi.fn().mockResolvedValue(respuesta);
  consulta.then = (resolve, reject) =>
    Promise.resolve(respuesta).then(resolve, reject);
  return consulta;
}

export function prepararSupabaseMisOrdenes({
  tecnico,
  ordenes = [],
  errorTecnico = null,
  errorOrdenes = null,
}) {
  const consultaTecnico = consultaSupabase({
    data: tecnico,
    error: errorTecnico,
  });
  const consultaOrdenes = consultaSupabase({
    data: ordenes,
    error: errorOrdenes,
  });
  const supabase = {
    from: vi.fn((tabla) =>
      tabla === "tecnicos" ? consultaTecnico : consultaOrdenes
    ),
  };

  return { supabase, consultaTecnico, consultaOrdenes };
}
