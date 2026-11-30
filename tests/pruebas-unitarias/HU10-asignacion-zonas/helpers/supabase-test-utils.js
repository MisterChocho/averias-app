import { vi } from "vitest";

export function consultaSupabase({ data = null, error = null } = {}) {
  const consulta = {};
  for (const metodo of ["select", "eq", "in", "order", "limit"]) {
    consulta[metodo] = vi.fn().mockReturnValue(consulta);
  }
  consulta.maybeSingle = vi.fn().mockResolvedValue({ data, error });
  consulta.single = vi.fn().mockResolvedValue({ data, error });
  consulta.then = (resolve, reject) =>
    Promise.resolve({ data, error }).then(resolve, reject);
  return consulta;
}

export function mockClienteSupabase({ rpc, tablas = {} } = {}) {
  return {
    from: vi.fn((tabla) =>
      consultaSupabase(tablas[tabla] || { data: [], error: null })
    ),
    rpc: rpc || vi.fn(),
  };
}
