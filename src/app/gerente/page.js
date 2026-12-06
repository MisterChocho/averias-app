import Link from "next/link";
import PanelRol from "@/components/PanelRol";
import { Aviso, btn } from "@/components/ui";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function GerenteInicio() {
  const { perfil } = await requireRol("gerente");
  const supabase = await createClient();
  const porAprobar = () => supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" })
    .is("aplicado_en", null).is("aprobado_en", null);
  // Sin anulados ni reportes si supabase/35_reportes_cargo.sql ya se ejecutó; si no, el conteo anterior.
  let { count, error } = await porAprobar().is("anulado_en", null);
  // Cargos con reporte del técnico o reclamo del cliente que aún esperan decisión (scripts 35 y 36).
  let observados = 0;
  if (error) ({ count } = await porAprobar());
  else {
    const r = await supabase.from("cargos_fuera_garantia").select("id", { head: true, count: "exact" })
      .is("aplicado_en", null).is("anulado_en", null)
      .or("and(reportado_en.not.is.null,aprobado_en.is.null),reclamado_en.not.is.null");
    if (r.error) {
      const s = await porAprobar().is("anulado_en", null).not("reportado_en", "is", null);
      observados = s.count ?? 0;
    } else observados = r.count ?? 0;
  }
  return (
    <div className="space-y-6">
      {(count > 0 || observados > 0) && <Aviso titulo="Cargos fuera de garantía" acciones={<Link href="/gerente/cargos" className={btn.chico}>Ver cargos</Link>}>
        {count > 0 && `${count} ${count === 1 ? "cargo por aprobar" : "cargos por aprobar"}. `}
        {observados > 0 && `${observados} con reporte del técnico o reclamo del cliente.`}
      </Aviso>}
      <PanelRol perfil={perfil} />
    </div>
  );
}
