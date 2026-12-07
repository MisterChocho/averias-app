import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import TablaCargos from "@/app/gerente/cargos/TablaCargos";
import { aprobarCargo } from "@/app/gerente/cargos/actions";

vi.mock("@/app/gerente/cargos/actions", () => ({ aprobarCargo: vi.fn() }));
vi.mock("@/app/gerente/cargos/reclamos", () => ({ mantenerCargo: vi.fn(), revertirAprobacion: vi.fn() }));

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
});

it("muestra los cargos aprobados y conciliados sin pedir datos en la fila", () => {
  const aprobado = { ...cargo, aprobado_en: "2026-12-01T20:00:00Z" };
  const conciliado = { ...cargo, id: "cargo-2", codigo_orden: "OR-000020", numero_recibo: "F001-37" };
  render(<TablaCargos cargos={[aprobado, conciliado]} />);

  const filas = screen.getAllByRole("row");
  expect(within(filas[1]).getByText("Listo para facturación")).toBeVisible();
  expect(within(filas[2]).getByText("Recibo vinculado")).toBeVisible();
  expect(within(filas[2]).getByText("F001-37")).toBeVisible();
  expect(within(filas[1]).getByRole("button", { name: "Revertir aprobación" })).toBeVisible();
  expect(within(filas[2]).queryByRole("button")).not.toBeInTheDocument();
  expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
});
