import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  crearOrdenCierre,
  perfilTecnico,
  tecnicoActivo,
} from "./fixtures/orden-cierre";
import { prepararSupabaseCierre } from "./helpers/mock-supabase-cierre";

const dependencias = vi.hoisted(() => ({
  requireRol: vi.fn(),
  createServerClient: vi.fn(),
  createBrowserClient: vi.fn(),
  revalidatePath: vi.fn(),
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

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import CerrarOrdenPage from "@/app/tecnico/mis-ordenes/cerrar/page";

describe("HU14 Cerrar orden", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ user: perfilTecnico });
  });

  it("CP-02: bloquea órdenes Asignada o En atención sin atenciones", async () => {
    for (const estado of ["Asignada", "En atención"]) {
      const orden = crearOrdenCierre({ estado, atenciones: [] });
      const { supabase } = prepararSupabaseCierre({
        tecnico: tecnicoActivo,
        orden,
      });
      dependencias.createServerClient.mockResolvedValue(supabase);

      const pagina = await CerrarOrdenPage({
        searchParams: Promise.resolve({ orden: orden.id }),
      });
      const vista = render(pagina);

      expect(
        screen.getByText("Primero registra la atención de la orden para poder cerrarla.")
      ).toBeVisible();
      expect(screen.queryByLabelText(/Fotografías/)).not.toBeInTheDocument();
      vista.unmount();
    }
  });
});
