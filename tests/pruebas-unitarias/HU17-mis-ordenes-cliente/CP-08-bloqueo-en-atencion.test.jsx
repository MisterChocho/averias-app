import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { MOTIVO, ordenPendiente } from "./fixtures/ordenes";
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
  it("CP-08: muestra el rechazo SQL y revalida la lista", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { usuario } = await renderMisOrdenes(dependencias.createClient, {
      ordenes: [ordenPendiente],
      errorCancelacion: {
        code: "P0001",
        message: "Esta orden no puede cancelarse en su estado actual.",
      },
    });
    await usuario.click(screen.getByRole("button", { name: "Cancelar orden" }));
    await usuario.type(screen.getByLabelText(/Motivo/), MOTIVO);
    await usuario.click(screen.getByRole("button", { name: "Sí, cancelar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Esta orden no puede cancelarse en su estado actual."
    );
    expect(screen.queryByText(/Se canceló la orden/)).not.toBeInTheDocument();
    expect(dependencias.revalidatePath).toHaveBeenCalledWith("/cliente/mis-ordenes");
  });
});
