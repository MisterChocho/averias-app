// HU09 · Administrar técnicos (JOJO-98 frontend) — Sneider Araneda
// El gerente da de alta técnicos y gestiona su estado operativo (Activo / Inactivo).
// Usa el backend de Luis y Jhosep (supabase/09_funciones_tecnicos.sql).
import { listarTecnicos } from "./actions";
import FormularioTecnico from "./FormularioTecnico";
import BotonEstado from "./BotonEstado";
import BotonLiberar from "./BotonLiberar";
import { Encabezado, Tarjeta, Tabla, Insignia, Aviso, Vacio, Avatar } from "@/components/ui";

export default async function GerenteTecnicos() {
  const res = await listarTecnicos();

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Gestión"
        titulo="Técnicos"
        descripcion="Da de alta al personal técnico y controla quién puede autoasignarse órdenes."
        acciones={res.ok && <Insignia tono="azul">{res.resumen.total} técnicos</Insignia>}
      />

      <FormularioTecnico />

      {!res.ok ? (
        <Aviso tipo="error">{res.error}</Aviso>
      ) : (
        <Tarjeta titulo="Técnicos registrados" icono="tecnicos" sinRelleno>
          {res.tecnicos.length === 0 ? (
            <Vacio icono="tecnicos" titulo="Aún no hay técnicos">
              Registra al primero con el formulario de arriba.
            </Vacio>
          ) : (
            <Tabla columnas={["Técnico", "DNI", "Contacto", "Zonas", "Órdenes activas", "Estado", { texto: "Acción", derecha: true }]}>
              {res.tecnicos.map((t) => (
                <tr key={t.id} className="align-top">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar nombre={t.nombre_completo} tamano="sm" />
                      <div>
                        <p className="font-medium text-slate-900">{t.nombre_completo}</p>
                        {!t.cuentaVinculada && <p className="text-xs text-amber-700">Sin cuenta de acceso</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-700">{t.dni}</td>
                  <td className="px-6 py-4 text-slate-700">
                    <p>{t.telefono}</p>
                    <p className="text-xs text-slate-500">{t.correo}</p>
                  </td>
                  <td className="px-6 py-4 text-slate-700">{t.zonas.length ? t.zonas.join(", ") : "—"}</td>
                  <td className="px-6 py-4 text-slate-700">
                    {t.ordenesActivas} de {t.maxOrdenes}
                  </td>
                  <td className="px-6 py-4">
                    <Insignia tono={t.estado === "Activo" ? "verde" : "gris"} punto>
                      {t.estado}
                    </Insignia>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap items-start justify-end gap-2">
                      {t.estado === "Inactivo" && t.ordenesActivas > 0 && (
                        <BotonLiberar tecnicoId={t.id} nombre={t.nombre_completo} activas={t.ordenesActivas} />
                      )}
                      <BotonEstado
                        tecnicoId={t.id}
                        nombre={t.nombre_completo}
                        estado={t.estado}
                        activas={t.ordenesActivas}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </Tabla>
          )}
        </Tarjeta>
      )}
    </div>
  );
}
