import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { filas } from "./fixtures/tiempos";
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

  it("CP-12: guarda 20 horas y muestra que no se cumple", async () => {
    const user = userEvent.setup();
    const { llamadasRpc } = await renderTiempos(dependencias.createClient, {
      fila: { ...filas.general, meta: 20 },
    });
    const input = screen.getByLabelText("Meta de tiempo total (horas)");
    await user.clear(input);
    await user.type(input, "20");
    await user.click(screen.getByRole("button", { name: "Guardar meta" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Meta guardada: 20 h.");
    expect(llamadasRpc).toContainEqual([
      "guardar_parametro",
      { p_clave: "meta_horas_solucion", p_valor: 20 },
    ]);
    expect(screen.getByText("No cumple")).toBeVisible();
  });
});
