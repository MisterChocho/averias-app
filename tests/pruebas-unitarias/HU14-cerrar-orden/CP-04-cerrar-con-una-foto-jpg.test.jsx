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

  it("CP-04: acepta JPG de hasta 5 MB y solicita guardarlo para la orden", async () => {
    const user = userEvent.setup();
    const orden = crearOrdenCierre();
    const server = prepararSupabaseCierre({
      tecnico: tecnicoActivo,
      orden,
    });
    const browser = prepararStorageCierre();
    dependencias.createServerClient.mockResolvedValue(server.supabase);
    dependencias.createBrowserClient.mockReturnValue(browser.supabase);

    render(
      <FormularioCierre orden={orden} atenciones={orden.atenciones} />
    );
    const foto = new File(
      [new Uint8Array(5 * 1024 * 1024)],
      "evidencia.jpg",
      { type: "image/jpeg" }
    );
    await user.upload(screen.getByLabelText(/Fotografías/), foto);
    await user.click(screen.getByRole("button", { name: "Cerrar orden" }));
    await user.click(screen.getByRole("button", { name: "Sí, cerrar orden" }));

    const ruta = browser.upload.mock.calls[0][0];
    await waitFor(() => {
      expect(browser.upload).toHaveBeenCalledWith(
        ruta,
        expect.objectContaining({ name: "evidencia.jpg", size: foto.size }),
        { contentType: "image/jpeg", upsert: false }
      );
      expect(server.consultas.insercionesEvidencia[0]).toEqual([
        { orden_id: orden.id, ruta, subido_por: perfilTecnico.id },
      ]);
      expect(server.consultas.actualizacionesOrden[0].valores).toMatchObject({
        estado: "Cerrada",
      });
    });
    expect(ruta).toMatch(new RegExp(`^${orden.id}/.+\\.jpg$`));
  });
});
