// HU15 · Autoatención: recomendaciones simples para problemas comunes (JOJO-147 frontend) — Sneider Araneda
// Lista las guías activas desde la base de datos. Verlas no registra nada; solo si el cliente confirma que le sirvieron se guarda una avería resuelta.
import Link from "next/link";
import Icono from "@/components/Icono";
import { Encabezado, Aviso, Vacio, btn } from "@/components/ui";
import { listarGuias } from "./actions";
import ConfirmarGuia from "./ConfirmarGuia";

export default async function ClienteAutoatencion() {
  const r = await listarGuias();

  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Autoatención"
        titulo="Resuelve problemas comunes"
        descripcion="Prueba estos pasos sencillos antes de reportar. No necesitas registrar nada para verlos."
      />

      {!r.ok ? (
        <Aviso
          tipo="error"
          acciones={
            r.reintentar && (
              <Link href="/cliente/autoatencion" className={btn.chico}>
                Reintentar
              </Link>
            )
          }
        >
          {r.error}
        </Aviso>
      ) : r.guias.length === 0 ? (
        <Vacio titulo="Por ahora no hay guías disponibles." />
      ) : (
        <div className="grid gap-3">
          {r.guias.map((g, indice) => (
            <details key={g.id} name="problemas-frecuentes" open={indice === 0} className="nexus-superficie nexus-acordeon">
              <summary>
                <span className="nexus-icono"><Icono nombre="ayuda" /></span>
                <span>{g.titulo}</span>
                <Icono nombre="chevron" />
              </summary>
              <ol className="nexus-acordeon-pasos space-y-3">
                {g.pasos.map((paso, i) => (
                  <li key={i} className="flex gap-3 text-sm text-slate-700">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-marca-50 text-xs font-semibold text-marca-700">
                      {i + 1}
                    </span>
                    <span>{paso}</span>
                  </li>
                ))}
              </ol>
              {g.tipoId && <ConfirmarGuia tipoId={g.tipoId} />}
            </details>
          ))}
        </div>
      )}

      <footer>
        <Aviso
          tipo="info"
          titulo="¿Sigue sin funcionar?"
          acciones={
            <Link href="/cliente/reportar" className={btn.chico}>
              <Icono nombre="averias" className="h-4 w-4" />
              Reportar una avería
            </Link>
          }
        >
          Puedes reportar la avería desde el sistema o comunicarte con nuestro Call Center para que te atiendan.
        </Aviso>
      </footer>
    </div>
  );
}