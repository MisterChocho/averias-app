import { vi } from "vitest";
import { filaOrdenHu07 } from "../fixtures/orden";

export function prepararAccionesOrden({
  estado = "Pendiente",
} = {}) {
  const consulta = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn().mockResolvedValue({
      data: filaOrdenHu07({ estado }),
      error: null,
    }),
  };
  consulta.select.mockReturnValue(consulta);
  consulta.eq.mockReturnValue(consulta);

  return {
    consulta,
    supabase: {
      from: vi.fn().mockReturnValue(consulta),
      rpc: vi.fn().mockResolvedValue({
        data: filaOrdenHu07({ estado }).codigo,
        error: null,
      }),
    },
  };
}
