import { vi } from "vitest";

export function crearSupabaseRpcMock({
  data = null,
  error = null,
} = {}) {
  return {
    rpc: vi.fn().mockResolvedValue({ data, error }),
  };
}
