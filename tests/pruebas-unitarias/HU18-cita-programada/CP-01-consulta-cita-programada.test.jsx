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

  it("CP-01: consulta la cita programada", async () => {
    await renderCita(dependencias.createClient, { orden: ordenConCita });

    expect(dependencias.requireRol).toHaveBeenCalledWith("cliente");
    expect(screen.getByText("ORD-000031")).toBeVisible();
    expect(screen.getByText("Fecha de atención")).toBeVisible();
    expect(screen.getByText(/3 de diciembre de 2026/)).toBeVisible();
    expect(screen.getByText("Franja horaria")).toBeVisible();
    expect(screen.getByText("Mañana")).toBeVisible();
    expect(screen.queryByText("Pendiente de programación")).not.toBeInTheDocument();
  });
});
