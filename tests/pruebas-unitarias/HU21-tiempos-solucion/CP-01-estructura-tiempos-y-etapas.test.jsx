import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { etapasEsperadas } from "./fixtures/tiempos";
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

  it("CP-01: presenta el total y las cuatro etapas en horas con un decimal", async () => {
    await renderTiempos(dependencias.createClient);

    expect(screen.getByRole("heading", { name: "Tiempo promedio total" })).toBeVisible();
    expect(screen.getByText("26.3 h")).toBeVisible();
    const lista = screen.getByRole("list", { name: "Permanencia por etapa" });
    const items = within(lista).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    etapasEsperadas.forEach((etapa, indice) => {
      expect(items[indice].textContent).toBe(`${etapa.nombre}${etapa.horas.toFixed(1)} h`);
    });
  });
});
