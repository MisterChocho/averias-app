import { vi } from "vitest";

export function prepararSupabaseCierre({
  tecnico,
  orden,
  filasCierre = [{ id: orden.id }],
  errorInsercion = null,
  errorCierre = null,
} = {}) {
  const consultas = {
    tecnicos: [],
    ordenes: [],
    insercionesEvidencia: [],
    actualizacionesOrden: [],
  };

  const crearConsultaOrden = () => {
    const consulta = {};
    consulta.select = vi.fn().mockReturnValue(consulta);
    consulta.eq = vi.fn().mockReturnValue(consulta);
    consulta.maybeSingle = vi.fn().mockResolvedValue({
      data: orden,
      error: null,
    });
    consulta.update = vi.fn((valores) => {
      const actualizacion = {};
      actualizacion.eq = vi.fn().mockReturnValue(actualizacion);
      actualizacion.select = vi.fn().mockReturnValue(actualizacion);
      actualizacion.then = (resolve, reject) =>
        Promise.resolve({ data: filasCierre, error: errorCierre }).then(
          resolve,
          reject
        );
      consultas.actualizacionesOrden.push({ valores, actualizacion });
      return actualizacion;
    });
    consultas.ordenes.push(consulta);
    return consulta;
  };

  const supabase = {
    from: vi.fn((tabla) => {
      if (tabla === "tecnicos") {
        const consulta = {};
        consulta.select = vi.fn().mockReturnValue(consulta);
        consulta.eq = vi.fn().mockReturnValue(consulta);
        consulta.maybeSingle = vi.fn().mockResolvedValue({
          data: tecnico,
          error: null,
        });
        consultas.tecnicos.push(consulta);
        return consulta;
      }

      if (tabla === "ordenes") return crearConsultaOrden();

      if (tabla === "evidencias") {
        const consulta = {
          insert: vi.fn().mockImplementation(async (filas) => {
            consultas.insercionesEvidencia.push(filas);
            return { error: errorInsercion };
          }),
        };
        return consulta;
      }

      throw new Error(`Tabla inesperada en el mock de HU14: ${tabla}`);
    }),
  };

  return { supabase, consultas };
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
