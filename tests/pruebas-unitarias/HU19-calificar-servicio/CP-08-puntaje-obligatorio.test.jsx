import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderCalificaciones } from "./helpers/calificaciones-test-utils";
import { COMENTARIO, ordenPorCalificarA } from "./fixtures/calificaciones";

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

  it("CP-08: requiere un puntaje antes de enviar", async () => {
    const { usuario, llamadasRpc } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarA],
    });

    await usuario.type(screen.getByLabelText(/Comentario/), COMENTARIO);
    await usuario.click(screen.getByRole("button", { name: "Enviar calificación" }));

    expect(screen.getByText("Elige un puntaje del 1 al 5.")).toBeVisible();
    expect(llamadasRpc).toHaveLength(0);
    expect(screen.queryByText("Gracias por calificar.")).not.toBeInTheDocument();
  });
});
