import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { ordenPendiente } from "./fixtures/ordenes";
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
  it("CP-07: exige un motivo no vacío antes de cancelar", async () => {
    const { usuario, llamadasRpc } = await renderMisOrdenes(dependencias.createClient, {
      ordenes: [ordenPendiente],
    });
    await usuario.click(screen.getByRole("button", { name: "Cancelar orden" }));
    await usuario.click(screen.getByRole("button", { name: "Sí, cancelar" }));

    const mensaje = "Escribe el motivo de la cancelación.";
    expect(await screen.findAllByText(mensaje)).toHaveLength(1);
    await usuario.type(screen.getByLabelText(/Motivo/), "    ");
    await usuario.click(screen.getByRole("button", { name: "Sí, cancelar" }));

    expect(await screen.findAllByText(mensaje)).toHaveLength(1);
    expect(llamadasRpc).toHaveLength(0);
    expect(screen.queryByText(/Se canceló la orden/)).not.toBeInTheDocument();
  });
});
