import { vi } from "vitest";

export function configurarConsultaClientes(createClient, respuesta) {
  const order = vi.fn().mockResolvedValue(respuesta);
  const select = vi.fn().mockReturnValue({ order });
  const insert = vi.fn();
  const update = vi.fn();
  const deleteRows = vi.fn();
  const from = vi.fn().mockReturnValue({
    select,
    insert,
    update,
    delete: deleteRows,
  });

  createClient.mockResolvedValue({ from });

  return { from, select, order, insert, update, deleteRows };
}
