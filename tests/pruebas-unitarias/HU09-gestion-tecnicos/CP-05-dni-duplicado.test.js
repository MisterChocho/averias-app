import { describe, expect, it, vi } from "vitest";
import { tecnicoLuis } from "./fixtures/tecnico";

const dependencias = vi.hoisted(() => ({
  createClient: vi.fn(),
  requireRol: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireRol: dependencias.requireRol,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: dependencias.createClient,
}));

import { registrarTecnico } from "@/app/gerente/tecnicos/actions";

describe("HU09 Gestión de técnicos", () => {
  it("CP-05", async () => {
    const mensaje = "Ya existe un técnico registrado con el DNI 70123456.";
    const supabase = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { code: "P0001", message: mensaje },
      }),
    };
    dependencias.requireRol.mockResolvedValue(undefined);
    dependencias.createClient.mockResolvedValue(supabase);

    const resultado = await registrarTecnico({
      nombre: tecnicoLuis.nombre_completo,
      dni: tecnicoLuis.dni,
      telefono: tecnicoLuis.telefono,
      correo: tecnicoLuis.correo,
    });

    expect(resultado).toEqual({
      ok: false,
      error: mensaje,
      errores: { dni: mensaje },
    });
    expect(supabase.rpc).toHaveBeenCalledWith("registrar_tecnico", {
      p_nombre: tecnicoLuis.nombre_completo,
      p_dni: tecnicoLuis.dni,
      p_telefono: tecnicoLuis.telefono,
      p_correo: tecnicoLuis.correo,
    });
  });
});
