import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ordenHu07 } from "./fixtures/orden";
import { prepararAccionesOrden } from "./helpers/acciones-test-utils";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requireRol: mocks.requireRol }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import {
  cargarOrdenParaModificar,
  modificarOrden,
} from "@/app/agente/ordenes/modificar/actions";
import ModificarOrdenPage from "@/app/agente/ordenes/modificar/page";

describe("HU07 Modificar orden", () => {
  it("CP-03", async () => {
    for (const estado of ["En atención", "Cerrada", "Cancelada"]) {
      const { supabase } = prepararAccionesOrden({ estado });
      mocks.requireRol.mockResolvedValue(undefined);
      mocks.createClient.mockResolvedValue(supabase);
      const datos = await cargarOrdenParaModificar(ordenHu07.id);

      expect(datos).toMatchObject({ ok: true, modificable: false });

      const pagina = await ModificarOrdenPage({
        searchParams: Promise.resolve({ orden: ordenHu07.id }),
      });
      const vista = render(pagina);
      expect(
        screen.getByText("Esta orden ya no puede modificarse")
      ).toBeVisible();
      vista.unmount();

      const resultado = await modificarOrden({
        ordenId: ordenHu07.id,
        direccion: "Jr. Nueva dirección 456",
        telefono: ordenHu07.telefono,
      });
      expect(resultado).toEqual({
        ok: false,
        error: "Esta orden ya no puede modificarse",
      });
      expect(supabase.rpc).not.toHaveBeenCalled();
    }
  });
});
