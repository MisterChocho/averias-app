import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { ordenesDelCliente } from "./fixtures/ordenes";
import { renderMisOrdenes } from "./helpers/ordenes-test-utils";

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

describe("HU17 Mis órdenes del cliente", () => {
  it("CP-04: permite cancelar únicamente órdenes Pendientes o Asignadas", async () => {
    const { container } = await renderMisOrdenes(dependencias.createClient, {
      ordenes: ordenesDelCliente,
    });
    let codigoActual;
    const cancelables = [];

    container.querySelectorAll("p.tabular-nums, button").forEach((elemento) => {
      if (elemento.matches("p.tabular-nums")) codigoActual = elemento.textContent.trim();
      if (elemento.matches("button") && elemento.textContent.trim() === "Cancelar orden") {
        cancelables.push(codigoActual);
      }
    });

    expect(cancelables).toEqual(["ORD-000005", "ORD-000004"]);
    expect(screen.getAllByRole("button", { name: "Cancelar orden" })).toHaveLength(2);
  });
});
