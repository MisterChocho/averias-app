import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import {
  MENSAJE_ERROR_CARGA,
  renderMisOrdenes,
} from "./helpers/ordenes-test-utils";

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
  it("CP-11: muestra el error al cargar y permite reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderMisOrdenes(dependencias.createClient, {
      errorLista: { code: "XX000", message: "fallo interno" },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(MENSAJE_ERROR_CARGA);
    expect(screen.getByRole("link", { name: "Reintentar" })).toHaveAttribute(
      "href",
      "/cliente/mis-ordenes"
    );
    expect(screen.queryByText(/^ORD-/)).not.toBeInTheDocument();
  });
});
