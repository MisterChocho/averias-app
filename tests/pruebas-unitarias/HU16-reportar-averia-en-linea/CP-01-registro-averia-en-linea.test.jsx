import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { averiaConTecnico, DESCRIPCION, tiposActivos } from "./fixtures/reporte";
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
  it("CP-01: registra la avería y muestra su código", async () => {
    const { usuario, llamadasRpc } = await renderReportar(dependencias.createClient, {
      tipos: tiposActivos,
      averia: averiaConTecnico,
    });
    await usuario.selectOptions(screen.getByLabelText(/Tipo de problema/), "2");
    await usuario.type(screen.getByLabelText(/Descripción/), DESCRIPCION);
    await usuario.click(screen.getByRole("button", { name: "Enviar reporte" }));

    expect(await screen.findByText("Recibimos tu reporte")).toBeVisible();
    expect(screen.getByText(/^AV-\d{6}$/)).toHaveTextContent("AV-000101");
    expect(llamadasRpc).toHaveLength(1);
    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
  });
});
