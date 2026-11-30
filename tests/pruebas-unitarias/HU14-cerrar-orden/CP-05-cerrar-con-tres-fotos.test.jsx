import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  crearOrdenCierre,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/orden-cierre";
import {
  mockearObjectUrls,
  prepararStorageCierre,
  prepararSupabaseCierre,
} from "./helpers/mock-supabase-cierre";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createServerClient: vi.fn(),
  createBrowserClient: vi.fn(),
  revalidatePath: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createServerClient,
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: dependencias.createBrowserClient,
}));

vi.mock("next/cache", () => ({
  revalidatePath: dependencias.revalidatePath,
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
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
    mockearObjectUrls();
  });

  it("CP-05: registra las tres fotografías seleccionadas para la misma orden", async () => {
    const user = userEvent.setup();
    const orden = crearOrdenCierre();
    const server = prepararSupabaseCierre({
      tecnico: tecnicoActivo,
      orden,
    });
    const browser = prepararStorageCierre();
    dependencias.createServerClient.mockResolvedValue(server.supabase);
    dependencias.createBrowserClient.mockReturnValue(browser.supabase);
    const fotos = [
      new File(["1"], "frente.jpg", { type: "image/jpeg" }),
      new File(["2"], "equipo.png", { type: "image/png" }),
      new File(["3"], "conexion.jpg", { type: "image/jpeg" }),
    ];

    render(
      <FormularioCierre orden={orden} atenciones={orden.atenciones} />
    );
    await user.upload(screen.getByLabelText(/Fotografías/), fotos);
    expect(screen.getByText("3 de 5")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Cerrar orden" }));
    await user.click(screen.getByRole("button", { name: "Sí, cerrar orden" }));

    await waitFor(() => {
      expect(browser.upload).toHaveBeenCalledTimes(3);
      expect(server.consultas.insercionesEvidencia[0]).toHaveLength(3);
    });
    const rutasSubidas = browser.upload.mock.calls.map(([ruta]) => ruta);
    expect(
      server.consultas.insercionesEvidencia[0].map((evidencia) => evidencia.ruta)
    ).toEqual(rutasSubidas);
    expect(
      server.consultas.insercionesEvidencia[0].every(
        (evidencia) => evidencia.orden_id === orden.id
      )
    ).toBe(true);
  });

  it("CP-05: deshabilita la selección al alcanzar el máximo de cinco fotos", async () => {
    const user = userEvent.setup();
    const orden = crearOrdenCierre();
    render(
      <FormularioCierre orden={orden} atenciones={orden.atenciones} />
    );
    const selector = screen.getByLabelText(/Fotografías/);
    const fotos = Array.from({ length: 5 }, (_, indice) =>
      new File([String(indice)], `foto-${indice + 1}.jpg`, {
        type: "image/jpeg",
      })
    );

    await user.upload(selector, fotos);

    expect(screen.getByText("5 de 5")).toBeVisible();
    expect(selector).toBeDisabled();
  });
});
