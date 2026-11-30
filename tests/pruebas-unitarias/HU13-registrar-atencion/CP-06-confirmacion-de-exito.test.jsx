import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { crearOrden } from "./fixtures/atencion";

const dependencias = vi.hoisted(() => ({
  registrarAtencion: vi.fn(),
  listarMisOrdenes: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/tecnico/mis-ordenes/actions", () => ({
  registrarAtencion: dependencias.registrarAtencion,
  listarMisOrdenes: dependencias.listarMisOrdenes,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: dependencias.push,
    refresh: dependencias.refresh,
  }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import FormularioAtencion from "@/app/tecnico/mis-ordenes/atencion/FormularioAtencion";
import TecnicoMisOrdenes from "@/app/tecnico/mis-ordenes/page";

describe("HU13 Registrar atención", () => {
  it("CP-06: presenta la confirmación de éxito al volver a Mis órdenes", async () => {
    const user = userEvent.setup();
    const orden = crearOrden();
    dependencias.registrarAtencion.mockResolvedValue({
      ok: true,
      codigo: orden.codigo,
      estado: "En atención",
      mensaje: `Atención de la orden ${orden.codigo} registrada correctamente.`,
    });
    dependencias.listarMisOrdenes.mockResolvedValue({
      ok: true,
      ordenes: [{ ...orden, estado: "En atención" }],
    });

    const formulario = render(
      <FormularioAtencion orden={orden} atenciones={[]} />
    );
    await user.type(screen.getByLabelText(/Diagnóstico/), "cable dañado");
    await user.type(
      screen.getByLabelText(/Solución aplicada/),
      "cambio de cable"
    );
    await user.click(
      screen.getByRole("button", { name: "Registrar atención" })
    );
    await user.click(screen.getByRole("button", { name: "Sí, registrar" }));

    await waitFor(() => {
      expect(dependencias.push).toHaveBeenCalledWith(
        `/tecnico/mis-ordenes?atendida=${encodeURIComponent(orden.codigo)}`
      );
    });
    formulario.unmount();

    render(
      await TecnicoMisOrdenes({
        searchParams: Promise.resolve({ atendida: orden.codigo }),
      })
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      `Atención de la orden ${orden.codigo} registrada correctamente.`
    );
    expect(dependencias.registrarAtencion).toHaveBeenCalledWith({
      ordenId: orden.id,
      diagnostico: "cable dañado",
      solucion: "cambio de cable",
    });
  });
});
