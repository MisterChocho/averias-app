import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderCita } from "./helpers/cita-test-utils";
import { ordenSinCita } from "./fixtures/cita";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU18 Consultar fecha de atención", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("CP-04: indica que la cita está pendiente de programación", async () => {
    const { container } = await renderCita(dependencias.createClient, { orden: ordenSinCita });

    expect(screen.getByText("Pendiente de programación")).toBeVisible();
    expect(container.querySelector("time")).toBeNull();
    expect(screen.queryByText("Franja horaria")).not.toBeInTheDocument();
  });
});
