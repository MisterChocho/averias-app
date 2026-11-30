import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { tiposActivos } from "./fixtures/reporte";
import { renderReportar } from "./helpers/reporte-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
  revalidatePath: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/cache", () => ({ revalidatePath: dependencias.revalidatePath }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU16 Reportar avería en línea", () => {
  it("CP-04: rechaza una descripción vacía o con espacios", async () => {
    const { usuario, llamadasRpc } = await renderReportar(dependencias.createClient, {
      tipos: tiposActivos,
    });
    await usuario.selectOptions(screen.getByLabelText(/Tipo de problema/), "2");
    await usuario.click(screen.getByRole("button", { name: "Enviar reporte" }));
    expect(await screen.findByText("Describe la avería.")).toBeVisible();

    await usuario.type(screen.getByLabelText(/Descripción/), "     ");
    await usuario.click(screen.getByRole("button", { name: "Enviar reporte" }));
    expect(screen.getByText("Describe la avería.")).toBeVisible();
    expect(llamadasRpc).toHaveLength(0);
    expect(screen.queryByText("Recibimos tu reporte")).not.toBeInTheDocument();
  });
});
