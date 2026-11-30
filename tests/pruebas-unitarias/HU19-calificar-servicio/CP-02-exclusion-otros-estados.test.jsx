import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderCalificaciones } from "./helpers/calificaciones-test-utils";
import { ordenPorCalificarA, ordenPorCalificarB } from "./fixtures/calificaciones";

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

  it("CP-02: filtra las órdenes por estado Cerrada", async () => {
    const { consultas } = await renderCalificaciones(dependencias.createClient, {
      ordenes: [ordenPorCalificarA, ordenPorCalificarB],
    });

    expect(consultas).toEqual([{ columna: "estado", valor: "Cerrada" }]);
    expect(within(screen.getByRole("region", { name: "Por calificar" })).getAllByRole("button", {
      name: "Enviar calificación",
    })).toHaveLength(2);
  });
});
