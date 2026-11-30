import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const guiaActionsMock = vi.hoisted(() => ({
  cargarGuia: vi.fn(),
  iniciarGuia: vi.fn(),
  guardarPaso: vi.fn(),
  finalizarGuia: vi.fn(),
  derivarATecnico: vi.fn(),
}));

vi.mock("@/app/agente/averias/guia/actions", () => ({
  cargarGuia: guiaActionsMock.cargarGuia,
  iniciarGuia: guiaActionsMock.iniciarGuia,
  guardarPaso: guiaActionsMock.guardarPaso,
  finalizarGuia: guiaActionsMock.finalizarGuia,
  derivarATecnico: guiaActionsMock.derivarATecnico,
}));

import GuiaDiagnosticoPage from "@/app/agente/averias/guia/page";

const averiaId = "22222222-2222-4222-8222-222222222222";
const guia = {
  titulo: "Guía de prueba",
  pasos: [{ orden: 1, instruccion: "Confirme la conexión." }],
};

describe("HU05 Valoración del cliente", () => {
  it("CP-03", async () => {
    guiaActionsMock.cargarGuia.mockResolvedValue({
      ok: true,
      averia: {
        id: averiaId,
        codigo: "AV-000501",
        estado: "En diagnóstico",
        tipo: "Conectividad",
        cliente: "Cliente de prueba",
        descripcion: "Falla de conexión",
        ultimoPaso: 1,
      },
      guia,
    });
    guiaActionsMock.finalizarGuia.mockResolvedValue({
      ok: true,
      resultado: "Resuelta",
      tiempoSeg: 60,
      redirigirA: `/agente/averias/valoracion?averia=${averiaId}`,
    });

    const pagina = await GuiaDiagnosticoPage({
      searchParams: Promise.resolve({ averia: averiaId }),
    });
    render(pagina);
    const user = userEvent.setup();

    expect(
      screen.queryByRole("link", {
        name: "Registrar valoración del cliente",
      })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Resuelta" }));

    expect(
      await screen.findByRole("link", {
        name: "Registrar valoración del cliente",
      })
    ).toHaveAttribute("href", `/agente/averias/valoracion?averia=${averiaId}`);

    expect(
      screen.getByRole("link", { name: "Volver a averías" })
    ).toHaveAttribute("href", "/agente/averias");
  });
});
