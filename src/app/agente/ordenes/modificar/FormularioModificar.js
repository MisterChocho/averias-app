"use client";

// HU07 · Modificar orden (JOJO-79 frontend) — Sneider Araneda
// Solo dirección y teléfono son editables; se necesita al menos un cambio para guardar.
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { modificarOrden } from "./actions";
import { FRANJAS, hoyLima, validarVisita } from "@/lib/visita";
import EstadoOrden from "../EstadoOrden";
import { Tarjeta, Aviso, Dato, Etiqueta, ErrorCampo, btn, campo } from "@/components/ui";

const TELEFONO_VALIDO = /^9[0-9]{8}$/;

export default function FormularioModificar({ orden }) {
  const router = useRouter();
  const [direccion, setDireccion] = useState(orden.direccion || "");
  const [telefono, setTelefono] = useState(orden.telefono || "");
  const [fecha, setFecha] = useState(orden.fechaVisita || "");
  const [franja, setFranja] = useState(orden.franja || "");
  const [errores, setErrores] = useState({});
  const errVisita = errores.visita || errores.fechaVisita || errores.franja;
  const [error, setError] = useState(null);
  const [enviando, startTransition] = useTransition();

  const hayCambios =
    direccion.trim() !== (orden.direccion || "") ||
    telefono !== (orden.telefono || "") ||
    fecha !== (orden.fechaVisita || "") ||
    franja !== (orden.franja || "");

  function guardar(ev) {
    ev.preventDefault();
    setError(null);

    const e = {};
    if (!direccion.trim()) e.direccion = "La dirección de atención es obligatoria.";
    if (!TELEFONO_VALIDO.test(telefono)) e.telefono = "El teléfono debe tener 9 dígitos y empezar con 9.";
    // La fecha solo se exige futura si la persona la cambió
    if (fecha !== (orden.fechaVisita || "")) {
      const v = validarVisita(fecha, franja);
      if (v) e.visita = v;
    } else if (!fecha !== !franja) {
      e.visita = "Indica la fecha y la franja horaria de la visita.";
    }
    setErrores(e);
    if (Object.keys(e).length) return;
    if (!hayCambios) return setError("No hay cambios para guardar. Modifica al menos un dato.");

    startTransition(async () => {
      const r = await modificarOrden({ ordenId: orden.id, direccion, telefono, fechaVisita: fecha, franja });
      if (!r.ok) {
        setErrores(r.errores || {});
        return setError(r.error);
      }
      router.push(`/agente/ordenes?modificada=${encodeURIComponent(r.codigo)}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={guardar} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Tarjeta titulo="Datos editables" descripcion="Puedes cambiar la dirección, el teléfono y la visita programada." icono="ubicacion">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Etiqueta htmlFor="direccion" obligatorio>
                Dirección de atención
              </Etiqueta>
              <input
                id="direccion"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                className={campo(errores.direccion)}
              />
              <ErrorCampo>{errores.direccion}</ErrorCampo>
            </div>
            <div>
              <Etiqueta htmlFor="telefono" obligatorio>
                Teléfono de contacto
              </Etiqueta>
              <input
                id="telefono"
                inputMode="numeric"
                maxLength={9}
                value={telefono}
                onChange={(e) => setTelefono(e.target.value.replace(/[^0-9]/g, ""))}
                className={campo(errores.telefono)}
              />
              <ErrorCampo>{errores.telefono}</ErrorCampo>
            </div>

            {/* HU25 · Fecha y franja de la visita */}
            <div>
              <Etiqueta htmlFor="fecha" opcional>
                Fecha de visita
              </Etiqueta>
              <input
                id="fecha"
                type="date"
                min={orden.fecha && orden.fecha < hoyLima() ? orden.fecha : hoyLima()}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className={campo(errVisita)}
              />
            </div>
            <div>
              <Etiqueta htmlFor="franja" opcional>
                Franja horaria
              </Etiqueta>
              <select
                id="franja"
                value={franja}
                onChange={(e) => setFranja(e.target.value)}
                className={campo(errVisita)}
              >
                <option value="">Sin programar</option>
                {FRANJAS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <ErrorCampo>{errVisita}</ErrorCampo>
            </div>
          </div>
        </Tarjeta>

        {error && <Aviso tipo="error">{error}</Aviso>}

        <div className="flex justify-end">
          <button type="submit" disabled={enviando || !hayCambios} className={btn.primario}>
            {enviando ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </div>

      <aside className="space-y-6">
        <Tarjeta titulo="Orden" descripcion="El estado y el código no cambian." icono="ordenes">
          <dl className="space-y-4">
            <div className="flex items-center justify-between">
              <Dato etiqueta="Código" valor={orden.codigo} />
              <EstadoOrden estado={orden.estado} />
            </div>
            <Dato etiqueta="Avería" valor={`${orden.averia} · ${orden.tipo}`} />
            <Dato etiqueta="Cliente" valor={orden.cliente} />
            <Dato etiqueta="Descripción" valor={orden.descripcion} />
          </dl>
          {orden.conTecnico && (
            <p className="mt-4 text-xs text-slate-500">Esta orden tiene técnico asignado: se le notificarán los cambios.</p>
          )}
        </Tarjeta>
      </aside>
    </form>
  );
}
