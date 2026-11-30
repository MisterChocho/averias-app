import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderCita } from "./helpers/cita-test-utils";
import { ordenConCita } from "./fixtures/cita";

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

  it("CP-06: presenta la cita en modo solo lectura", async () => {
    const { container } = await renderCita(dependencias.createClient, { orden: ordenConCita });

    expect(container.querySelector("form, input, textarea, select")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(Array.from(container.querySelectorAll("a"), (link) => link.textContent.trim())).toEqual(["Mis órdenes"]);
  });
});
