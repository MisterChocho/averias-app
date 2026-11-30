import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderCalificaciones } from "./helpers/calificaciones-test-utils";
import { ordenPorCalificarA } from "./fixtures/calificaciones";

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

  it("CP-09: bloquea comentarios de 501 caracteres", async () => {
    const { usuario, llamadasRpc } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarA],
    });
    const comentario = screen.getByLabelText(/Comentario/);

    await usuario.click(screen.getByRole("button", { name: "4 estrellas" }));
    await usuario.click(comentario);
    await usuario.paste("a".repeat(501));
    await usuario.click(screen.getByRole("button", { name: "Enviar calificación" }));

    expect(screen.getByText("El comentario no puede pasar de 500 caracteres.")).toBeVisible();
    expect(llamadasRpc).toHaveLength(0);
  });

  it("CP-09: acepta comentarios de 500 caracteres", async () => {
    const { usuario, llamadasRpc } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarA],
    });
    const comentario = screen.getByLabelText(/Comentario/);

    await usuario.click(screen.getByRole("button", { name: "4 estrellas" }));
    await usuario.click(comentario);
    await usuario.paste("a".repeat(500));
    await usuario.click(screen.getByRole("button", { name: "Enviar calificación" }));

    expect(await screen.findByText("Gracias por calificar.")).toBeVisible();
    expect(llamadasRpc).toHaveLength(1);
  });
});
