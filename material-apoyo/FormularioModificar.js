"use client";

// HU07 · Modificar orden (JOJO-79 frontend) — Sneider Araneda
// Solo dirección y teléfono son editables; se necesita al menos un cambio para guardar.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { modificarOrden } from "./actions";
import EstadoOrden from "../EstadoOrden";

export default function FormularioModificar({ orden }) {
  const router = useRouter();
  const [direccion, setDireccion] = useState(orden.direccion || "");
  const [telefono, setTelefono] = useState(orden.telefono || "");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [enviando, startTransition] = useTransition();

  const hayCambios =
    direccion.trim() !== (orden.direccion || "") || telefono.replace(/\s+/g, "") !== (orden.telefono || "");

  function guardar(ev) {
    ev.preventDefault();
    setError(null);

    const e = {};
    if (!direccion.trim()) e.direccion = "La dirección de atención es obligatoria.";
    if (!/^[0-9]{9}$/.test(telefono.replace(/\s+/g, ""))) e.telefono = "El teléfono debe tener 9 dígitos.";
    setErrores(e);
    if (Object.keys(e).length) return;
    if (!hayCambios) return setError("No hay cambios para guardar. Modifica al menos un dato.");

    startTransition(async () => {
      const r = await modificarOrden({ ordenId: orden.id, direccion, telefono });
      if (!r.ok) {
        setErrores(r.errores || {});
        return setError(r.error);
      }
      router.push(`/agente/ordenes?modificada=${encodeURIComponent(r.codigo)}`);
      router.refresh();
    });
  }

  const clase = (campo) =>
    `mt-1 w-full rounded-md border px-3 py-2 text-sm focus:outline-none ${
      errores[campo] ? "border-red-500 bg-red-50" : "border-slate-300 focus:border-blue-600"
    }`;

  return (
    <form onSubmit={guardar} className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <p className="flex flex-wrap items-center gap-2">
          <strong>{orden.codigo}</strong>
          <EstadoOrden estado={orden.estado} />
          <span className="text-slate-500">
            Avería {orden.averia} · {orden.tipo} · Cliente: {orden.cliente}
          </span>
        </p>
        <p className="mt-1 text-slate-600">{orden.descripcion}</p>
        {orden.conTecnico && (
          <p className="mt-2 text-xs text-slate-500">Esta orden tiene técnico asignado: se le notificarán los cambios.</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="direccion" className="block text-sm font-medium text-slate-700">
            Dirección de atención <span className="text-red-600">*</span>
          </label>
          <input
            id="direccion"
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            className={clase("direccion")}
          />
          {errores.direccion && <p className="mt-1 text-sm text-red-600">{errores.direccion}</p>}
        </div>
        <div>
          <label htmlFor="telefono" className="block text-sm font-medium text-slate-700">
            Teléfono de contacto <span className="text-red-600">*</span>
          </label>
          <input
            id="telefono"
            inputMode="numeric"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            className={clase("telefono")}
          />
          {errores.telefono && <p className="mt-1 text-sm text-red-600">{errores.telefono}</p>}
        </div>
      </div>

      {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={enviando || !hayCambios}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {enviando ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}
