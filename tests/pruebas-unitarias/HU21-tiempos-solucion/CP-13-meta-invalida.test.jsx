import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

  it("CP-13: rechaza cero y una meta vacía sin guardar", async () => {
    const user = userEvent.setup();
    const { llamadasRpc } = await renderTiempos(dependencias.createClient);
    const input = screen.getByLabelText("Meta de tiempo total (horas)");

    await user.type(input, "0");
    await user.click(screen.getByRole("button", { name: "Guardar meta" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("La meta debe ser mayor que cero.");
    });

    await user.clear(input);
    await user.click(screen.getByRole("button", { name: "Guardar meta" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("La meta debe ser mayor que cero.");
    });
    expect(llamadasRpc.filter(([nombre]) => nombre === "guardar_parametro")).toHaveLength(0);
  });
});
