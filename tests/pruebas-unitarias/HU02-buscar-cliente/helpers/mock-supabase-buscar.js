import { vi } from "vitest";

export function configurarSupabaseBuscar(
  createClient,
  { clientes, averias = [], errorClientes = null, errorAverias = null }
) {
  const limitClientes = vi.fn((limite) =>
    Promise.resolve({
      data: clientes.slice(0, limite),
      error: errorClientes,
    })
  );
  const orClientes = vi.fn(() => ({ limit: limitClientes }));
  const selectClientes = vi.fn(() => ({ or: orClientes }));
  const fromClientes = vi.fn(() => ({ select: selectClientes }));

  const limitAverias = vi.fn((limite) =>
    Promise.resolve({
      data: averias.slice(0, limite),
      error: errorAverias,
    })
  );
  const orderAverias = vi.fn(() => ({ limit: limitAverias }));
  const eqAverias = vi.fn(() => ({ order: orderAverias }));
  const selectAverias = vi.fn(() => ({ eq: eqAverias }));
  const fromAverias = vi.fn(() => ({ select: selectAverias }));

  const from = vi.fn((tabla) => {
    if (tabla === "clientes") return { select: selectClientes };
    if (tabla === "averias") return { select: selectAverias };
    throw new Error(`Tabla inesperada en la prueba: ${tabla}`);
  });

  createClient.mockResolvedValue({ from });

  return {
    from,
    fromClientes,
    fromAverias,
    selectClientes,
    orClientes,
    limitClientes,
    selectAverias,
    eqAverias,
    orderAverias,
    limitAverias,
  };
}
