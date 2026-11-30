import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { ordenAsignada, ordenPendiente } from "./fixtures/ordenes";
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
  it("CP-02: presenta solo las órdenes permitidas por la política de cliente", async () => {
    const { select, order } = await renderMisOrdenes(dependencias.createClient, {
      ordenes: [ordenPendiente, ordenAsignada],
    });

    // El aislamiento por cliente lo aplica la política RLS de la base de datos.
    expect(screen.getAllByText(/^ORD-\d{6}$/).map((nodo) => nodo.textContent)).toEqual([
      "ORD-000005",
      "ORD-000004",
    ]);
    expect(screen.queryByText("ORD-000003")).not.toBeInTheDocument();
    expect(select).toHaveBeenCalledOnce();
    expect(order).toHaveBeenCalledOnce();
  });
});
