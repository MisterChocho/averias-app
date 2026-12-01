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
  listarMisOrdenes: vi.fn(),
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

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/app/tecnico/mis-ordenes/actions", () => ({
  listarMisOrdenes: dependencias.listarMisOrdenes,
}));

import CerrarOrdenPage from "@/app/tecnico/mis-ordenes/cerrar/page";
import TecnicoMisOrdenes from "@/app/tecnico/mis-ordenes/page";
import { cargarOrdenParaCierre } from "@/app/tecnico/mis-ordenes/cerrar/actions";

describe("HU14 Cerrar orden", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
    mockearObjectUrls();
  });

  it("CP-01: permite cerrar una orden propia con atención y muestra éxito", async () => {
    const user = userEvent.setup();
    const orden = crearOrdenCierre();
    const server = prepararSupabaseCierre({
      tecnico: tecnicoActivo,
      orden,
    });
    const browser = prepararStorageCierre();
    dependencias.createServerClient.mockResolvedValue(server.supabase);
    dependencias.createBrowserClient.mockReturnValue(browser.supabase);
    dependencias.listarMisOrdenes.mockResolvedValue({
      ok: true,
      ordenes: [],
    });

    const formulario = render(
      await CerrarOrdenPage({
        searchParams: Promise.resolve({ orden: orden.id }),
      })
    );
    await user.upload(
      screen.getByLabelText(/Fotografías/),
      new File(["foto"], "evidencia.jpg", { type: "image/jpeg" })
    );
    await user.click(screen.getByRole("button", { name: "Cerrar orden" }));
    await user.click(screen.getByRole("button", { name: "Sí, cerrar orden" }));

    const ruta = browser.upload.mock.calls[0][0];
    await waitFor(() => {
      expect(browser.upload).toHaveBeenCalledWith(
        ruta,
        expect.objectContaining({ name: "evidencia.jpg" }),
        { contentType: "image/jpeg", upsert: false }
      );
      expect(server.supabase.rpc).toHaveBeenCalledWith("cerrar_orden_con_cobertura", {
        p_orden_id: orden.id, p_rutas: [ruta], p_motivo: null, p_importe_esperado: null,
      });
      expect(dependencias.push).toHaveBeenCalledWith(
        `/tecnico/mis-ordenes?cerrada=${encodeURIComponent(orden.codigo)}`
      );
    });

    formulario.unmount();
    render(
      await TecnicoMisOrdenes({
        searchParams: Promise.resolve({ cerrada: orden.codigo }),
      })
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      `Orden ${orden.codigo} cerrada correctamente.`
    );
  });

  it("CP-01: bloquea el cierre de una orden asignada a otro técnico", async () => {
    const ordenAjena = crearOrdenCierre({
      tecnicoId: "66666666-6666-4666-8666-666666666666",
    });
    const server = prepararSupabaseCierre({
      tecnico: tecnicoActivo,
      orden: ordenAjena,
    });
    dependencias.createServerClient.mockResolvedValue(server.supabase);

    const resultado = await cargarOrdenParaCierre(ordenAjena.id);

    expect(resultado).toMatchObject({
      ok: false,
      error: "Solo puedes cerrar órdenes asignadas a ti.",
    });
  });
});
