import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const COLUMNAS = "id,codigo_orden,motivo,importe,creado_en,periodo_previsto,numero_recibo,periodo_recibo";

export async function consultarMisCargos(id) {
  await requireRol("cliente");
  const supabase = await createClient();
  const consulta = supabase.from("cargos_fuera_garantia")
    .select(id ? `${COLUMNAS},documento` : COLUMNAS);

  return id
    ? consulta.eq("id", id).maybeSingle()
    : consulta.order("creado_en", { ascending: false }).order("id", { ascending: false }).limit(100);
}
