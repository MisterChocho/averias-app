import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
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

  it("CP-03: muestra el promedio manual de permanencia en cada etapa", async () => {
    await renderTiempos(dependencias.createClient);

    const promedios = [
      ["Reportada y En diagnóstico", [2, 4, 6]],
      ["Pendiente", [5, 5, 6]],
      ["Asignada", [2, 3, 4]],
      ["En atención", [10, 14, 18]],
    ];
    const lista = within(screen.getByRole("list", { name: "Permanencia por etapa" }));
    const items = lista.getAllByRole("listitem");
    promedios.forEach(([nombre, valores], indice) => {
      const promedio = valores.reduce((suma, valor) => suma + valor, 0) / valores.length;
      expect(items[indice].textContent).toBe(`${nombre}${promedio.toFixed(1)} h`);
    });
  });
});
