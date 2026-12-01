import Link from "next/link";
import PanelRol from "@/components/PanelRol";
import { Aviso, btn } from "@/components/ui";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function GerenteInicio() {
  const { perfil } = await requireRol("gerente");
  const supabase = await createClient();
  const { count } = await supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" }).is("aplicado_en", null);
  return (
    <div className="space-y-6">
      {count > 0 && <Aviso titulo="Cargos fuera de garantía" acciones={<Link href="/gerente/cargos" className={btn.chico}>Ver cargos</Link>}>
        {count} {count === 1 ? "cargo con recibo pendiente" : "cargos con recibo pendiente"}.
      </Aviso>}
      <PanelRol perfil={perfil} />
    </div>
  );
}
