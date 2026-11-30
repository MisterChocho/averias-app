// HU05 · Registrar valoración del cliente (JOJO-72 frontend) — Sneider Araneda
// Se abre desde la guía (HU04) con /agente/averias/valoracion?averia=<id>
import Link from "next/link";
import { cargarParaValoracion } from "./actions";
import FormularioValoracion from "./FormularioValoracion";

export default async function ValoracionPage({ searchParams }) {
  const { averia } = await searchParams;
  const datos = averia
    ? await cargarParaValoracion(averia)
    : { ok: false, error: "Elige una avería resuelta para registrar la valoración." };

  return (
    <section className="space-y-6">
      <div>
        <Link href="/agente/averias" className="text-sm text-blue-700 hover:underline">
          ← Volver a averías
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Valoración del cliente</h1>
        <p className="text-slate-600">Pide al cliente que valore la atención antes de cerrarla.</p>
      </div>

      {!datos.ok ? (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">{datos.error}</p>
      ) : (
        <FormularioValoracion averia={datos.averia} existente={datos.existente} />
      )}
    </section>
  );
}
