import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import TablaCargos from "@/app/gerente/cargos/TablaCargos";
import { aprobarCargo, registrarRecibo } from "@/app/gerente/cargos/actions";

vi.mock("@/app/gerente/cargos/actions", () => ({ aprobarCargo: vi.fn(), registrarRecibo: vi.fn() }));

const cargo = { id: "cargo-1", codigo_orden: "OR-000015", documento: "12345678",
  motivo: "Reemplazo de router", importe: "40", periodo_previsto: "2027-01-01" };

it("aprueba el cargo de la orden en un clic sin enviar datos de facturación", async () => {
  const user = userEvent.setup();
  aprobarCargo.mockResolvedValue({ aprobado: true });
  render(<TablaCargos cargos={[cargo]} />);

  await user.click(screen.getByRole("button", { name: "Aprobar cargo de OR-000015" }));

  expect(await screen.findByText("Aprobado")).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(aprobarCargo).toHaveBeenCalledTimes(1);
  const [cargoId, , datos] = aprobarCargo.mock.calls[0];
  expect(cargoId).toBe(cargo.id);
  expect([...datos]).toHaveLength(0);
  expect(registrarRecibo).not.toHaveBeenCalled();
});

// JSDOM no implementa la apertura modal.
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: { configurable: true, value() { this.open = true; } },
  close: { configurable: true, value() { this.open = false; } },
});

it("abre la orden elegida con su periodo sugerido y guarda el recibo sin cargar un archivo", async () => {
  const user = userEvent.setup();
  const otro = { ...cargo, id: "cargo-2", codigo_orden: "OR-000020", periodo_previsto: "2027-02-01", aprobado_en: "2026-12-01T20:00:00Z" };
  registrarRecibo.mockResolvedValueOnce({ error: "Facturación indica otro periodo." })
    .mockResolvedValueOnce({ mensaje: "Recibo vinculado." });
  render(<TablaCargos cargos={[cargo, otro]} />);

  await user.click(screen.getByRole("button", { name: "Registrar recibo de OR-000020" }));
  const dialogo = within(await screen.findByRole("dialog", { name: "Registrar recibo" }));
  expect(dialogo.getByLabelText(/Periodo del recibo/)).toHaveValue("2027-02");
  const numero = dialogo.getByLabelText(/Número de recibo/);
  expect(numero).toHaveFocus();
  await user.type(numero, "F001-37");
  await user.click(dialogo.getByRole("button", { name: "Vincular recibo" }));
  expect(await dialogo.findByRole("alert")).toHaveTextContent("Facturación indica otro periodo.");
  expect(numero).toHaveValue("F001-37");
  await user.click(dialogo.getByRole("button", { name: "Vincular recibo" }));

  expect(await screen.findByText("OR-000020 · Recibo vinculado.")).toBeVisible();
  expect(screen.queryByRole("dialog")).toBeNull();
  const [cargoId, datos] = registrarRecibo.mock.calls.at(-1);
  expect(cargoId).toBe(otro.id);
  expect(Object.fromEntries(datos)).toEqual({ numero_recibo: "F001-37", periodo_recibo: "2027-02" });
});
