import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderCita } from "./helpers/cita-test-utils";
import { ordenProgramada, ordenSinCita } from "./fixtures/cita";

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

  it("CP-05: muestra la fecha nueva tras programar la cita", async () => {
    const anterior = await renderCita(dependencias.createClient, { orden: ordenSinCita });
    expect(screen.getByText("Pendiente de programación")).toBeVisible();
    anterior.unmount();

    await renderCita(dependencias.createClient, { orden: ordenProgramada });

    expect(screen.getByText(/10 de diciembre de 2026/)).toBeVisible();
    expect(screen.getByText("Tarde")).toBeVisible();
    expect(screen.queryByText("Pendiente de programación")).not.toBeInTheDocument();
  });
});
