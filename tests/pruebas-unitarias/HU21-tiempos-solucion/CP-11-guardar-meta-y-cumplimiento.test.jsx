import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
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

  it("CP-11: guarda 30 horas, confirma el guardado y muestra cumplimiento", async () => {
    const user = userEvent.setup();
    const { view, llamadasRpc } = await renderTiempos(dependencias.createClient);
    await user.type(screen.getByLabelText("Meta de tiempo total (horas)"), "30");
    await user.click(screen.getByRole("button", { name: "Guardar meta" }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Meta guardada: 30 h.");
    });
    expect(llamadasRpc).toContainEqual([
      "guardar_parametro",
      { p_clave: "meta_horas_solucion", p_valor: 30 },
    ]);
    expect(dependencias.revalidatePath).toHaveBeenCalledWith("/gerente/tiempos");
    expect(dependencias.refresh).toHaveBeenCalledOnce();

    view.unmount();
    await renderTiempos(dependencias.createClient, {
      fila: { ...filas.general, meta: 30 },
    });
    expect(screen.getByText("Cumple")).toBeVisible();
  });
});
