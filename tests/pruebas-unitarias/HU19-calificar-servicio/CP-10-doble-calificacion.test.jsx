import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("CP-10: muestra el error de negocio de doble calificación", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { usuario } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarA],
      errorCalificar: { code: "P0001", message: "Ya calificaste este servicio." },
    });

    await usuario.click(screen.getByRole("button", { name: "4 estrellas" }));
    await usuario.click(screen.getByRole("button", { name: "Enviar calificación" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Ya calificaste este servicio.");
    expect(screen.queryByText("Gracias por calificar.")).not.toBeInTheDocument();
  });

  it("CP-10: convierte duplicados de base de datos en mensaje amigable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { usuario } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarA],
      errorCalificar: { code: "23505", message: "duplicate key value" },
    });

    await usuario.click(screen.getByRole("button", { name: "2 estrellas" }));
    await usuario.click(screen.getByRole("button", { name: "Enviar calificación" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Ya calificaste este servicio.");
  });
});
