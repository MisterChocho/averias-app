import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { averiaConTecnico, DESCRIPCION, tipoConTecnico, tiposActivos } from "./fixtures/reporte";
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
  it("CP-05: deriva a visita técnica y recibe estado No resuelta", async () => {
    const { usuario } = await renderReportar(dependencias.createClient, {
      tipos: tiposActivos,
      averia: averiaConTecnico,
    });
    await usuario.selectOptions(
      screen.getByLabelText(/Tipo de problema/),
      String(tipoConTecnico.id)
    );
    expect(screen.getByText("Este tipo de problema se atiende con una visita técnica.")).toBeVisible();
    await usuario.type(screen.getByLabelText(/Descripción/), DESCRIPCION);
    await usuario.click(screen.getByRole("button", { name: "Enviar reporte" }));

    expect(await screen.findByText("No resuelta")).toBeVisible();
    expect(screen.queryByText("Reportada")).not.toBeInTheDocument();
    // HU06 lista esta avería sin orden en «Averías sin orden».
  });
});
