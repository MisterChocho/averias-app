import { describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import { guiasActivas } from "./fixtures/guias";
import { renderGuias } from "./helpers/guias-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(async () => ({ perfil: { rol: "cliente" } })),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/link", () => ({ default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a> }));

describe("HU15 Autoatención con guías de ayuda", () => {
  it("CP-03: numera los pasos en el orden definido y usa frases sencillas", async () => {
    await renderGuias(dependencias.createClient, { guias: guiasActivas });

    const listas = screen.getAllByRole("list");
    expect(listas).toHaveLength(2);
    expect(within(listas[0]).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "1Mira que los cables estén bien conectados.",
      "2Revisa que no estén doblados ni sueltos.",
    ]);

    const pasos = screen.getAllByRole("listitem");
    expect(pasos).toHaveLength(5);
    pasos.forEach((paso) => {
      const frase = paso.lastElementChild.textContent.trim();
      expect(frase.split(/\s+/).length).toBeLessThanOrEqual(12);
      expect(frase).not.toMatch(/router|coaxial|fibra|hdmi|dns|ip\b|firmware/i);
    });
  });
});
