"use server";

// HU16 · Reportar avería en línea (cliente).
// NOTA: usa las políticas RLS (averias_cliente_insertar). Si Luis entrega un RPC
// "registrar_averia_cliente", solo hay que cambiar el cuerpo de reportarAveria.
import { createClient } from "@/lib/supabase/server";
import { requireRol } from "@/lib/auth";

const MENSAJE_ERROR = "No se pudo registrar tu reporte. Intenta nuevamente.";

export async function listarTiposCliente() {
  await requireRol("cliente");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tipos_averia")
    .select("id, nombre, requiere_tecnico")
    .eq("activo", true)
    .order("nombre", { ascending: true });
  if (error) {
    console.error("[reportar] tipos", error.code, error.message);
    return { ok: false, error: "No se pudo cargar la información." };
  }
  return { ok: true, tipos: data || [] };
}

export async function reportarAveria({ tipoId, descripcion }) {
  const { perfil } = await requireRol("cliente");

  const errores = {};
  if (!tipoId) errores.tipo = "Selecciona el tipo de problema";
  if (!descripcion || !descripcion.trim()) errores.descripcion = "Cuéntanos qué está pasando";
  if (Object.keys(errores).length) return { ok: false, errores };

  const supabase = await createClient();

  const { data: cli, error: e1 } = await supabase
    .from("clientes")
    .select("id")
    .eq("perfil_id", perfil.id)
    .maybeSingle();
  if (e1 || !cli) {
    console.error("[reportar] cliente", e1?.message);
    return { ok: false, error: "Tu cuenta no está asociada a un cliente. Comunícate con el Call Center." };
  }

  const { data: tipo } = await supabase
    .from("tipos_averia")
    .select("requiere_tecnico")
    .eq("id", Number(tipoId))
    .eq("activo", true)
    .maybeSingle();
  if (!tipo) return { ok: false, errores: { tipo: "Selecciona un tipo válido" } };

  const { data, error } = await supabase
    .from("averias")
    .insert({
      cliente_id: cli.id,
      tipo_averia_id: Number(tipoId),
      descripcion: descripcion.trim(),
      canal: "web",
      estado: tipo.requiere_tecnico ? "No resuelta" : "Reportada",
    })
    .select("id, codigo, estado")
    .single();

  if (error) {
    console.error("[reportar] insertar", error.code, error.message);
    return { ok: false, error: MENSAJE_ERROR };
  }
  return { ok: true, averia: data };
}
