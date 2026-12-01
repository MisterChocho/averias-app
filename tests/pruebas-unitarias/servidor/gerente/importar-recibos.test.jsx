import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { FormularioConfirmaciones } from "@/app/gerente/cargos/FormulariosCargos";
import { confirmarRecibos } from "@/app/gerente/cargos/actions";

vi.mock("@/app/gerente/cargos/actions", () => ({
  guardarTarifa: vi.fn(),
  confirmarRecibos: vi.fn(),
}));

it("muestra el archivo y envía el lote solo al confirmarlo", async () => {
  const user = userEvent.setup();
  const texto = "orden,numero_recibo,periodo_recibo\nOR-000020,F001-37,2027-01\nOR-000015,,";
  const archivo = new File([texto], "facturacion.csv", { type: "text/csv" });
  archivo.text = async () => texto;
  confirmarRecibos.mockResolvedValue({ mensaje: "1 cargo vinculado a recibos." });
  render(<FormularioConfirmaciones hayPendientes />);

  await user.upload(screen.getByLabelText(/Seleccionar CSV/), archivo);
  expect(await screen.findByText("OR-000020")).toBeVisible();
  expect(screen.getByText("F001-37 · 2027-01")).toBeVisible();
  expect(screen.getByText("1 fila sin recibo")).toBeVisible();
  expect(confirmarRecibos).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Confirmar lote" }));
  expect(await screen.findByText("1 cargo vinculado a recibos.")).toBeVisible();
  expect(confirmarRecibos).toHaveBeenCalledTimes(1);
  expect(confirmarRecibos.mock.calls[0][1].get("confirmaciones")).toBe(texto);
});
