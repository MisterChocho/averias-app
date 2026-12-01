import { vi } from "vitest";

export function prepararSupabaseCierre({
  tecnico,
  orden,
} = {}) {
  const tablas = { tecnicos: tecnico, ordenes: orden, tarifa_fuera_garantia: { importe: null } };
  const respuesta = orden?.estado === "Cerrada"
    ? { error: { code: "P0001", message: "Esta orden ya está cerrada." } }
    : { data: { codigo: orden?.codigo }, error: null };
  const supabase = {
    rpc: vi.fn().mockResolvedValue(respuesta),
    from: vi.fn((tabla) => {
      if (!Object.hasOwn(tablas, tabla)) throw new Error(`Tabla inesperada en el mock de HU14: ${tabla}`);
      const consulta = {};
      consulta.select = vi.fn().mockReturnValue(consulta);
      consulta.eq = vi.fn().mockReturnValue(consulta);
      consulta.maybeSingle = vi.fn().mockResolvedValue({ data: tablas[tabla], error: null });
      return consulta;
    }),
  };

  return { supabase };
}

export function prepararStorageCierre({ errorCarga = null } = {}) {
  const upload = vi.fn().mockResolvedValue({ error: errorCarga });
  const storage = {
    from: vi.fn(() => ({ upload })),
  };
  return { supabase: { storage }, storage, upload };
}

export function mockearObjectUrls() {
  let contador = 0;
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => `blob:hu14-${++contador}`),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
}
