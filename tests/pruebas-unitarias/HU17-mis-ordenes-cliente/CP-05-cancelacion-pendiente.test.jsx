import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { ID_PENDIENTE, MOTIVO, ordenPendiente } from "./fixtures/ordenes";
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
  it("CP-05: cancela una orden Pendiente y confirma con su código", async () => {
    const { usuario, llamadasRpc } = await renderMisOrdenes(dependencias.createClient, {
      ordenes: [ordenPendiente],
      codigoCancelada: "ORD-000005",
    });
    await usuario.click(screen.getByRole("button", { name: "Cancelar orden" }));
    await usuario.type(screen.getByLabelText(/Motivo/), MOTIVO);
    await usuario.click(screen.getByRole("button", { name: "Sí, cancelar" }));

    expect(await screen.findByText("Se canceló la orden ORD-000005.")).toBeVisible();
    expect(llamadasRpc).toEqual([
      {
        nombre: "cancelar_orden_cliente",
        parametros: { p_orden_id: ID_PENDIENTE, p_motivo: MOTIVO },
      },
    ]);
    expect(dependencias.revalidatePath).toHaveBeenCalledWith("/cliente/mis-ordenes");
    expect(dependencias.refresh).toHaveBeenCalled();
  });
});
