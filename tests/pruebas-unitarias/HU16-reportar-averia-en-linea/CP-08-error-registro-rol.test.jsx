import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { DESCRIPCION, tiposActivos } from "./fixtures/reporte";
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
  it("CP-08: informa si la función SQL rechaza el rol", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { usuario } = await renderReportar(dependencias.createClient, {
      tipos: tiposActivos,
      errorRegistro: {
        code: "P0001",
        message: "Solo un cliente puede reportar una avería en línea.",
      },
    });
    await usuario.selectOptions(screen.getByLabelText(/Tipo de problema/), "2");
    await usuario.type(screen.getByLabelText(/Descripción/), DESCRIPCION);
    await usuario.click(screen.getByRole("button", { name: "Enviar reporte" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Solo un cliente puede reportar una avería en línea."
    );
    expect(screen.queryByText("Recibimos tu reporte")).not.toBeInTheDocument();
  });
});
