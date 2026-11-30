import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { filas, tecnicoId } from "./fixtures/tiempos";
import { renderTiempos } from "./helpers/tiempos-test-utils";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
  revalidatePath: vi.fn(),
  refresh: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: dependencias.createClient }));
vi.mock("@/lib/auth", () => ({ requireRol: dependencias.requireRol }));
vi.mock("next/cache", () => ({ revalidatePath: dependencias.revalidatePath }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: dependencias.refresh }),
  redirect: dependencias.redirect,
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }) => <a href={href} {...props}>{children}</a>,
}));
vi.mock("next/form", () => ({
  default: ({ action, children, ...props }) => <form action={action} {...props}>{children}</form>,
}));

describe("HU21 Monitorear tiempo de solución", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dependencias.requireRol.mockResolvedValue({ perfil: { rol: "gerente" } });
  });

  it("CP-08: combina filtros, parámetros y selecciones", async () => {
    const { llamadasRpc } = await renderTiempos(dependencias.createClient, {
      fila: filas.combinada,
      busqueda: { tecnico: tecnicoId, zona: "2", tipo: "3" },
    });

    expect(llamadasRpc).toContainEqual([
      "tiempos_atencion",
      { p_tecnico_id: tecnicoId, p_zona_id: 2, p_tipo_id: 3 },
    ]);
    expect(screen.getByLabelText("Técnico")).toHaveValue(tecnicoId);
    expect(screen.getByLabelText("Zona")).toHaveValue("2");
    expect(screen.getByLabelText("Tipo de avería")).toHaveValue("3");
    expect(screen.getByText("33.0 h")).toBeVisible();
  });
});
