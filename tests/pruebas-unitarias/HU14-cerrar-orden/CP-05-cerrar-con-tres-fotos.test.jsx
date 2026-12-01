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
      expect(server.supabase.rpc).toHaveBeenCalledTimes(1);
    });
    const rutasSubidas = browser.upload.mock.calls.map(([ruta]) => ruta);
    expect(server.supabase.rpc).toHaveBeenCalledWith("cerrar_orden_con_cobertura", {
      p_orden_id: orden.id, p_rutas: rutasSubidas, p_motivo: null, p_importe_esperado: null,
    });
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

  it("sube en paralelo y, si falla una foto, reintenta solo esa foto", async () => {
    const user = userEvent.setup();
    const orden = crearOrdenCierre();
    const server = prepararSupabaseCierre({ tecnico: tecnicoActivo, orden });
    const browser = prepararStorageCierre();
    const respuestas = [];
    browser.upload.mockImplementation(() => new Promise((resolve) => respuestas.push(resolve)));
    dependencias.createServerClient.mockResolvedValue(server.supabase);
    dependencias.createBrowserClient.mockReturnValue(browser.supabase);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      render(<FormularioCierre orden={orden} atenciones={orden.atenciones} />);
      const fotos = ["frente", "cable", "salida"].map((nombre) => new File(["foto"], `${nombre}.jpg`, { type: "image/jpeg" }));
      await user.upload(screen.getByLabelText(/Fotografías/), fotos);
      await user.click(screen.getByRole("button", { name: "Cerrar orden" }));
      await user.click(screen.getByRole("button", { name: "Sí, cerrar orden" }));

      expect(browser.upload).toHaveBeenCalledTimes(3);
      expect(server.supabase.rpc).not.toHaveBeenCalled();
      respuestas[0]({ error: null });
      respuestas[1]({ error: { message: "Se interrumpió la subida" } });
      respuestas[2]({ error: null });
      expect(await screen.findByText(/algunas fotos no se pudieron subir/i)).toBeVisible();
      expect(server.supabase.rpc).not.toHaveBeenCalled();

      browser.upload.mockResolvedValue({ error: null });
      await user.click(screen.getByRole("button", { name: "Cerrar orden" }));
      await user.click(screen.getByRole("button", { name: "Sí, cerrar orden" }));

      await waitFor(() => {
        expect(browser.upload).toHaveBeenCalledTimes(4);
        expect(browser.upload.mock.calls[3][1]).toBe(fotos[1]);
        expect(server.supabase.rpc).toHaveBeenCalledTimes(1);
        const rutas = [0, 3, 2].map((indice) => browser.upload.mock.calls[indice][0]);
        expect(server.supabase.rpc.mock.calls[0][1].p_rutas).toEqual(rutas);
      });
    } finally {
      log.mockRestore();
    }
  });

  it("programa un cargo solo cuando se confirma el daño y se adjunta evidencia", async () => {
    const user = userEvent.setup();
    const orden = crearOrdenCierre();
    const server = prepararSupabaseCierre({ tecnico: tecnicoActivo, orden });
    const browser = prepararStorageCierre();
    dependencias.createServerClient.mockResolvedValue(server.supabase);
    dependencias.createBrowserClient.mockReturnValue(browser.supabase);
    render(<FormularioCierre orden={orden} atenciones={orden.atenciones} tarifa="45.50" />);

    await user.upload(screen.getByLabelText(/Fotografías/), new File(["foto"], "cable.jpg", { type: "image/jpeg" }));
    await user.click(screen.getByRole("checkbox", { name: /daño atribuible al cliente/i }));
    await user.click(screen.getByRole("button", { name: "Cerrar orden" }));
    expect(screen.getByText(/describe el daño atribuible al cliente con al menos/i)).toBeVisible();
    expect(browser.upload).not.toHaveBeenCalled();

    const motivo = "Cable cortado por el cliente";
    await user.type(screen.getByLabelText(/motivo del cargo/i), motivo);
    await user.click(screen.getByRole("button", { name: "Cerrar orden" }));
    await user.click(screen.getByRole("button", { name: "Sí, cerrar orden" }));
    await waitFor(() => {
      expect(server.supabase.rpc).toHaveBeenCalledWith("cerrar_orden_con_cobertura", {
        p_orden_id: orden.id, p_rutas: [browser.upload.mock.calls[0][0]],
        p_motivo: motivo, p_importe_esperado: "45.50",
      });
    });
  });
});
