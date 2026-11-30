// HU07 · Modificar orden (JOJO-79 frontend) — Sneider Araneda
// Se abre con /agente/ordenes/modificar?orden=<id> desde el botón «Modificar» de la lista de órdenes
import Link from "next/link";
import { cargarOrdenParaModificar } from "./actions";
import FormularioModificar from "./FormularioModificar";

export default async function ModificarOrdenPage({ searchParams }) {
  const { orden } = await searchParams;
  const datos = orden
    ? await cargarOrdenParaModificar(orden)
    : { ok: false, error: "Elige una orden de la lista para modificarla." };

  return (
    <section className="space-y-6">
      <div>
        <Link href="/agente/ordenes" className="text-sm text-blue-700 hover:underline">
          ← Volver a órdenes
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Modificar orden</h1>
        <p className="text-slate-600">Corrige la dirección de atención o el teléfono de contacto.</p>
      </div>

      {!datos.ok ? (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{datos.error}</p>
      ) : !datos.modificable ? (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">Esta orden ya no puede modificarse</p>
      ) : (
        <FormularioModificar orden={datos.orden} />
      )}
    </section>
  );
}
