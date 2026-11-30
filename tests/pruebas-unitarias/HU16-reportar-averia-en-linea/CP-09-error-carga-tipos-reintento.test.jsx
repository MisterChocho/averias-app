import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import {
  MENSAJE_ERROR_CARGA,
  renderReportar,
} from "./helpers/reporte-test-utils";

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
  it("CP-09: informa el error al cargar tipos y permite reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderReportar(dependencias.createClient, {
      errorTipos: { code: "XX000", message: "fallo interno" },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(MENSAJE_ERROR_CARGA);
    expect(screen.getByRole("link", { name: "Reintentar" })).toHaveAttribute(
      "href",
      "/cliente/reportar"
    );
    expect(screen.queryByRole("button", { name: "Enviar reporte" })).not.toBeInTheDocument();
  });
});
