import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { averiaIdOrden, datosOrden } from "./fixtures/orden";

const supabaseMocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  rpc: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: supabaseMocks.createClient,
}));

vi.mock("@/lib/auth", () => ({
  requireRol: supabaseMocks.requireRol,
}));

vi.mock("next/cache", () => ({
  revalidatePath: supabaseMocks.revalidatePath,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import { registrarOrden } from "@/app/agente/ordenes/actions";
import FormularioOrden from "@/app/agente/ordenes/nueva/FormularioOrden";

describe("HU06 Registrar orden de avería", () => {
  beforeEach(() => {
    supabaseMocks.requireRol.mockResolvedValue(undefined);
    supabaseMocks.rpc.mockResolvedValue({
      data: "OR-000609",
      error: null,
    });
    supabaseMocks.createClient.mockResolvedValue({ rpc: supabaseMocks.rpc });
  });

  it("CP-09", async () => {
    render(<FormularioOrden datos={datosOrden} />);

    expect(screen.queryByDisplayValue("OR-000609")).toBeNull();
    expect(screen.queryByLabelText(/fecha.*registro/i)).toBeNull();
    expect(screen.queryByLabelText(/hora.*registro/i)).toBeNull();
    expect(screen.queryByLabelText(/agente/i)).toBeNull();

    const resultado = await registrarOrden({
      averiaId: averiaIdOrden,
      direccion: "Av. Los Olivos 123",
      telefono: "912345678",
      horario: "Tardes",
      codigo: "OR-MANIPULADO",
      fechaRegistro: "1999-01-01T00:00:00.000Z",
      hora: "00:00",
      agenteId: "88888888-8888-4888-8888-888888888888",
      estado: "Cerrada",
    });

    expect(resultado.codigo).toBe("OR-000609");
    expect(supabaseMocks.rpc).toHaveBeenCalledWith("registrar_orden", {
      p_averia_id: averiaIdOrden,
      p_direccion: "Av. Los Olivos 123",
      p_telefono: "912345678",
      p_horario: "Tardes",
      p_fecha_visita: null,
      p_franja: null,
    });
  });
});
