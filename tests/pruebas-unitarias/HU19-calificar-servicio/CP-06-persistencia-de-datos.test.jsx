import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderCalificaciones } from "./helpers/calificaciones-test-utils";
import { COMENTARIO, ID_ORDEN_B, ordenPorCalificarB } from "./fixtures/calificaciones";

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

  it("CP-06: persiste el puntaje y normaliza el comentario", async () => {
    const { usuario, llamadasRpc } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarB],
    });

    // La función SQL asigna cliente_id desde la sesión y fecha con now().
    await usuario.click(screen.getByRole("button", { name: "3 estrellas" }));
    await usuario.type(screen.getByLabelText(/Comentario/), `  ${COMENTARIO}  `);
    await usuario.click(screen.getByRole("button", { name: "Enviar calificación" }));

    expect(await screen.findByText("Gracias por calificar.")).toBeVisible();
    expect(llamadasRpc).toEqual([{
      nombre: "calificar_servicio",
      parametros: {
        p_orden_id: ID_ORDEN_B,
        p_puntaje: 3,
        p_comentario: COMENTARIO,
      },
    }]);
  });
});
