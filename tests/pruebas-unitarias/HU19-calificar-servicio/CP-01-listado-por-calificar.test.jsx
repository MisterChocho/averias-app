import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderCalificaciones } from "./helpers/calificaciones-test-utils";
import { ordenesCerradas } from "./fixtures/calificaciones";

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

  it("CP-01: lista las órdenes pendientes de calificación", async () => {
    await renderCalificaciones(dependencias.createClient, { ordenes: ordenesCerradas });
    const region = screen.getByRole("region", { name: "Por calificar" });

    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
    expect(within(region).getAllByText(/^ORD-/).map((elemento) => elemento.textContent)).toEqual([
      "ORD-000010",
      "ORD-000011",
    ]);
    expect(within(region).queryByText("ORD-000009")).not.toBeInTheDocument();
  });
});
