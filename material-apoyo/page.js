// HU04 · Guía de diagnóstico (JOJO-65 frontend) — Sneider Araneda
// Se abre desde HU03 con /agente/averias/guia?averia=<id>
import Link from "next/link";
import { cargarGuia } from "./actions";
import GuiaDiagnostico from "./GuiaDiagnostico";

export default async function GuiaDiagnosticoPage({ searchParams }) {
  const { averia } = await searchParams;
  const datos = averia
    ? await cargarGuia(averia)
    : { ok: false, error: "Elige una avería para abrir su guía de diagnóstico." };

  return (
    <section className="space-y-6">
      <div>
        <Link href="/agente/averias" className="text-sm text-blue-700 hover:underline">
          ← Volver a averías
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Guía de diagnóstico</h1>
        <p className="text-slate-600">Sigue los pasos con el cliente para resolver la falla por teléfono.</p>
      </div>

      {!datos.ok ? (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">{datos.error}</p>
      ) : (
        <GuiaDiagnostico averia={datos.averia} guia={datos.guia} />
      )}
    </section>
  );
}
