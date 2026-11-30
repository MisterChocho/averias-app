import { vi } from "vitest";

export function consultaSupabase(respuesta) {
  const consulta = {};
  for (const metodo of ["select", "order", "not", "in", "eq", "limit"]) {
    consulta[metodo] = vi.fn().mockReturnValue(consulta);
  }
  consulta.maybeSingle = vi.fn().mockResolvedValue(respuesta);
  consulta.single = vi.fn().mockResolvedValue(respuesta);
  consulta.then = (resolve, reject) =>
    Promise.resolve(respuesta).then(resolve, reject);
  return consulta;
}

export function mockClienteCapacidad({ tablas = {}, rpc, storage } = {}) {
  return {
    from: vi.fn((tabla) =>
      consultaSupabase(
        tablas[tabla] || { data: [], error: null }
      )
    ),
    rpc: rpc || vi.fn(),
    storage,
  };
}
