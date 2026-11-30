import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderCita } from "./helpers/cita-test-utils";
import { ID_ORDEN, ordenConCita } from "./fixtures/cita";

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

  it("CP-02: presenta la fecha exacta de la base de datos", async () => {
    const { consultas } = await renderCita(dependencias.createClient, { orden: ordenConCita });
    const fecha = screen.getByText(/3 de diciembre de 2026/);

    expect(fecha).toHaveAttribute("datetime", "2026-12-03");
    expect(screen.getByText("Mañana")).toBeVisible();
    expect(consultas).toEqual([{ columna: "id", valor: ID_ORDEN }]);
  });
});
