import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { MENSAJE_ERROR_CARGA, renderCalificaciones } from "./helpers/calificaciones-test-utils";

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

describe("HU19 Calificar el servicio recibido", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("CP-12: muestra el error de carga y permite reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    await renderCalificaciones(dependencias.createClient, {
      errorLista: { code: "XX000", message: "fallo interno" },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(MENSAJE_ERROR_CARGA);
    expect(screen.getByRole("link", { name: "Reintentar" })).toHaveAttribute(
      "href",
      "/cliente/calificaciones"
    );
    expect(screen.queryByRole("region", { name: "Por calificar" })).not.toBeInTheDocument();
  });
});
