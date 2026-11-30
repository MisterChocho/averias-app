import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { averiaSinTecnico, DESCRIPCION, tipoSinTecnico, tiposActivos } from "./fixtures/reporte";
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
  it("CP-06: registra como Reportada la avería que no requiere técnico", async () => {
    const { usuario, llamadasRpc } = await renderReportar(dependencias.createClient, {
      tipos: tiposActivos,
      averia: averiaSinTecnico,
    });
    await usuario.selectOptions(
      screen.getByLabelText(/Tipo de problema/),
      String(tipoSinTecnico.id)
    );
    expect(screen.getByText(/prueba las recomendaciones de Autoatención/)).toBeVisible();
    await usuario.type(screen.getByLabelText(/Descripción/), DESCRIPCION);
    await usuario.click(screen.getByRole("button", { name: "Enviar reporte" }));

    expect(await screen.findByText("Reportada")).toBeVisible();
    expect(screen.queryByText("No resuelta")).not.toBeInTheDocument();
    expect(llamadasRpc[0].parametros.p_tipo_id).toBe(1);
  });
});
