import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { averiaSinTecnico, DESCRIPCION, tiposActivos } from "./fixtures/reporte";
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
  it("CP-07: confirma código y estado, y enlaza a mis órdenes", async () => {
    const { usuario } = await renderReportar(dependencias.createClient, {
      tipos: tiposActivos,
      averia: averiaSinTecnico,
    });
    await usuario.selectOptions(screen.getByLabelText(/Tipo de problema/), "1");
    await usuario.type(screen.getByLabelText(/Descripción/), DESCRIPCION);
    await usuario.click(screen.getByRole("button", { name: "Enviar reporte" }));

    expect(await screen.findByText("Recibimos tu reporte")).toBeVisible();
    expect(screen.getByText("AV-000102")).toBeVisible();
    expect(screen.getByText("Reportada")).toBeVisible();
    expect(screen.getByRole("link", { name: /Ir a mis órdenes/ })).toHaveAttribute(
      "href",
      "/cliente/mis-ordenes"
    );
    expect(screen.queryByRole("button", { name: "Enviar reporte" })).not.toBeInTheDocument();
  });
});
