import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { falso } from "../servidor/_ayudas/supabaseFalso.js";
import {
  averiaIdOrden,
} from "./fixtures/orden";
import {
  registrarOrdenMock,
  renderFormularioOrden,
  routerPushMock,
} from "./helpers/formulario-test-utils";

const consultasMock = vi.hoisted(() => ({
  listarOrdenes: vi.fn(),
  listarAveriasSinOrden: vi.fn(),
}));

vi.mock("@/app/agente/ordenes/datos", () => ({
  listarOrdenes: consultasMock.listarOrdenes,
  listarAveriasSinOrden: consultasMock.listarAveriasSinOrden,
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRol: vi.fn() }));
vi.mock("@/lib/supabase/server", async () => {
  const { clienteFalso } = await import("../servidor/_ayudas/supabaseFalso.js");
  return { createClient: async () => clienteFalso };
});

import AgenteOrdenes from "@/app/agente/ordenes/page";

afterEach(() => {
  falso.reset();
  vi.useRealTimers();
});

describe("HU06 Registrar orden de avería", () => {
  it.each([
    ["sin visita programada", "", ""],
    ["con visita programada en la mañana", "2026-12-02", "Mañana"],
  ])("CP-11 · guarda y muestra el código %s", async (_caso, fechaVisita, franja) => {
    vi.setSystemTime(new Date("2026-12-01T15:00:00Z"));
    const user = userEvent.setup();
    const formulario = renderFormularioOrden();
    const acciones = await vi.importActual("@/app/agente/ordenes/actions");
    registrarOrdenMock.mockImplementation(acciones.registrarOrden);
    falso.rpc("registrar_orden", { data: "OR-000611", error: null });

    if (fechaVisita) {
      fireEvent.change(screen.getByLabelText(/Fecha de visita/), { target: { value: fechaVisita } });
      await user.selectOptions(screen.getByLabelText(/Franja horaria/), franja);
    }

    await user.click(screen.getByRole("button", { name: "Registrar orden" }));
    await user.click(await screen.findByRole("button", { name: "Sí, registrar" }));

    expect(falso.llamadasA("registrar_orden")).toHaveLength(1);
    expect(falso.llamadasA("registrar_orden")[0].args).toEqual({
      p_averia_id: averiaIdOrden,
      p_direccion: "Av. Los Olivos 123",
      p_telefono: "912345678",
      p_horario: null,
      p_fecha_visita: fechaVisita || null,
      p_franja: franja || null,
    });
    expect(routerPushMock).toHaveBeenCalledWith(
      "/agente/ordenes?registrada=OR-000611"
    );
    formulario.unmount();

    consultasMock.listarOrdenes.mockResolvedValue({
      ok: true,
      ordenes: [],
    });
    consultasMock.listarAveriasSinOrden.mockResolvedValue({
      ok: true,
      averias: [],
    });
    const pagina = await AgenteOrdenes({
      searchParams: Promise.resolve({ registrada: "OR-000611" }),
    });
    render(pagina);

    expect(screen.getByText("OR-000611")).toBeVisible();
    expect(screen.getByText(/registrada correctamente/)).toBeVisible();
  });
});
