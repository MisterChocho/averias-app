import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderCalificaciones } from "./helpers/calificaciones-test-utils";
import { ordenYaCalificada } from "./fixtures/calificaciones";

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

  it("CP-11: muestra las calificaciones anteriores solo en lectura", async () => {
    await renderCalificaciones(dependencias.createClient, { ordenes: [ordenYaCalificada] });
    const region = within(screen.getByRole("region", { name: "Ya calificadas" }));

    expect(region.getByText("ORD-000009")).toBeVisible();
    expect(region.getByText("4 de 5")).toBeVisible();
    expect(region.getByText(/Muy buen trato del técnico\./)).toBeVisible();
    expect(region.queryByRole("button")).not.toBeInTheDocument();
    expect(region.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByText(/editar|eliminar/i)).not.toBeInTheDocument();
  });
});
