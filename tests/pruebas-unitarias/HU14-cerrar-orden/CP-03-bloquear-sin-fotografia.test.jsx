import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { crearOrdenCierre } from "./fixtures/orden-cierre";
import { mockearObjectUrls } from "./helpers/mock-supabase-cierre";

const dependencias = vi.hoisted(() => ({
  cerrarOrden: vi.fn(),
  createBrowserClient: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/tecnico/mis-ordenes/cerrar/actions", () => ({
  cerrarOrden: dependencias.cerrarOrden,
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: dependencias.createBrowserClient,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: dependencias.push,
    refresh: dependencias.refresh,
  }),
}));

import FormularioCierre from "@/app/tecnico/mis-ordenes/cerrar/FormularioCierre";

describe("HU14 Cerrar orden", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockearObjectUrls();
  });

  it("CP-03: impide confirmar el cierre sin fotografías", async () => {
    const user = userEvent.setup();
    render(
      <FormularioCierre orden={crearOrdenCierre()} atenciones={[]} />
    );

    await user.click(screen.getByRole("button", { name: "Cerrar orden" }));

    expect(
      screen.getByText("Adjunta al menos una fotografía como evidencia.")
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Sí, cerrar orden" })
    ).not.toBeInTheDocument();
    expect(dependencias.createBrowserClient).not.toHaveBeenCalled();
    expect(dependencias.cerrarOrden).not.toHaveBeenCalled();
  });
});
