import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function consultarMisCargos(id) {
  await requireRol("cliente");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("listar_notas_cargo", { p_cargo_id: id ?? null });
  return { data: id ? data?.[0] ?? null : data ?? [], error };
}
