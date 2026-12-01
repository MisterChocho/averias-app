import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import TablaCargos from "@/app/gerente/cargos/TablaCargos";
import { registrarRecibo } from "@/app/gerente/cargos/actions";

vi.mock("@/app/gerente/cargos/actions", () => ({ registrarRecibo: vi.fn() }));

// JSDOM no implementa la apertura modal.
Object.defineProperties(HTMLDialogElement.prototype, {
  showModal: { configurable: true, value() { this.open = true; } },
  close: { configurable: true, value() { this.open = false; } },
});

it("abre la orden elegida con su periodo sugerido y guarda el recibo sin cargar un archivo", async () => {
  const user = userEvent.setup();
  const cargo = { id: "cargo-1", codigo_orden: "OR-000015", documento: "12345678",
    motivo: "Reemplazo de router", importe: "40", periodo_previsto: "2027-01-01" };
  const otro = { ...cargo, id: "cargo-2", codigo_orden: "OR-000020", periodo_previsto: "2027-02-01" };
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
