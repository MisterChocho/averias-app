import { render } from "@testing-library/react";
import GerenteTiempos from "@/app/gerente/tiempos/page";
import { filas, opciones } from "../fixtures/tiempos";

export async function renderTiempos(
  createClient,
  {
    fila = filas.general,
    errorRpc = null,
    errorGuardar = null,
    busqueda = {},
  } = {}
) {
  const tablas = [];
  const llamadasRpc = [];
  const rpc = async (nombre, parametros) => {
    llamadasRpc.push([nombre, parametros]);
    if (nombre === "tiempos_atencion") {
      return { data: [fila], error: errorRpc };
    }

    if (nombre === "guardar_parametro") {
      return { data: null, error: errorGuardar };
    }

    throw new Error(`RPC inesperado en HU21: ${nombre}`);
  };

  const from = (tabla) => {
    tablas.push(tabla);
    const consulta = {
      select: () => consulta,
      order: () => consulta,
      then: (resolve, reject) =>
        Promise.resolve({ data: opciones[tabla] ?? [], error: null }).then(
          resolve,
          reject
        ),
    };
    return consulta;
  };

  const supabase = { from, rpc };
  createClient.mockResolvedValue(supabase);

  const view = render(
    await GerenteTiempos({ searchParams: Promise.resolve(busqueda) })
  );

  return { view, supabase, rpc, from, tablas, llamadasRpc };
}
