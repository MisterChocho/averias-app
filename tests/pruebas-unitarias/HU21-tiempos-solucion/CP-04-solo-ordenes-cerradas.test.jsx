import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderTiempos } from "./helpers/tiempos-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  revalidatePath: vi.fn(),
  refresh: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/cache", () => ({ revalidatePath: dependencias.revalidatePath }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: dependencias.refresh }),
  redirect: dependencias.redirect,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock("next/form", () => ({
  default: ({ action, children, ...props }) => <form action={action} {...props}>{children}</form>,
}));

describe("HU21 Monitorear tiempo de solución", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ perfil: { rol: "gerente" } });
  });

  it("CP-04: consulta una vez los tiempos y no lee directamente órdenes", async () => {
    const { llamadasRpc, tablas } = await renderTiempos(dependencias.createClient);

    expect(screen.getByText("Basado en 3 órdenes cerradas.")).toBeVisible();
    expect(llamadasRpc.filter(([nombre]) => nombre === "tiempos_atencion")).toHaveLength(1);
    expect(tablas).not.toContain("ordenes");
  });
});
