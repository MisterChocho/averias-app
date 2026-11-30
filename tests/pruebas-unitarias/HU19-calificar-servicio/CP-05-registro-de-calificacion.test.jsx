import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderCalificaciones } from "./helpers/calificaciones-test-utils";
import { ID_ORDEN_A, ordenPorCalificarA } from "./fixtures/calificaciones";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
  revalidatePath: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/cache", () => ({ revalidatePath: dependencias.revalidatePath }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: dependencias.refresh }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU19 Calificar el servicio recibido", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-05: guarda la calificación y la muestra en Ya calificadas", async () => {
    const { usuario, llamadasRpc, unmount } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarA],
    });

    await usuario.click(screen.getByRole("button", { name: "4 estrellas" }));
    await usuario.type(screen.getByLabelText(/Comentario/), "El técnico llegó puntual y resolvió el problema.");
    await usuario.click(screen.getByRole("button", { name: "Enviar calificación" }));

    expect(await screen.findByText("Gracias por calificar.")).toBeVisible();
    expect(llamadasRpc).toEqual([{
      nombre: "calificar_servicio",
      parametros: {
        p_orden_id: ID_ORDEN_A,
        p_puntaje: 4,
        p_comentario: "El técnico llegó puntual y resolvió el problema.",
      },
    }]);
    expect(dependencias.refresh).toHaveBeenCalled();
    expect(dependencias.revalidatePath).toHaveBeenCalledWith("/cliente/calificaciones");

    unmount();
    const calificada = {
      ...ordenPorCalificarA,
      calificaciones: [{
        puntaje: 4,
        comentario: "El técnico llegó puntual y resolvió el problema.",
        fecha: "2026-11-30T12:00:00Z",
      }],
    };
    await renderCalificaciones(dependencias.createClient, { ordenes: [calificada] });

    const pendientes = screen.getByRole("region", { name: "Por calificar" });
    const calificadas = within(screen.getByRole("region", { name: "Ya calificadas" }));
    expect(calificadas.getByText("ORD-000010")).toBeVisible();
    expect(calificadas.getByText("4 de 5")).toBeVisible();
    expect(within(pendientes).queryByText("ORD-000010")).not.toBeInTheDocument();
  });
});
