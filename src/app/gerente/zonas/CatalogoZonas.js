"use client";

// HU26 · Catálogo de zonas (JOJO-217 frontend) — Sneider Araneda
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { guardarZona, cambiarEstadoZona } from "./catalogo/actions";
import Icono from "@/components/Icono";
import { Tarjeta, Tabla, Aviso, Insignia, Vacio, Etiqueta, ErrorCampo, btn, campo } from "@/components/ui";

export default function CatalogoZonas({ zonas, tecnicos }) {
  const router = useRouter();
  const [editando, setEditando] = useState(null); // null = nueva · { id, nombre } = editar
  const [nombre, setNombre] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);
  const [enviando, startTransition] = useTransition();

  const tecnicosPorZona = (id) => tecnicos.filter((t) => t.zonaIds.includes(id)).length;

  function nueva() {
    setEditando(null);
    setNombre("");
    setError(null);
    setExito(null);
    setAbierto(true);
  }

  function editar(z) {
    setEditando(z);
    setNombre(z.nombre);
    setError(null);
    setExito(null);
    setAbierto(true);
  }

  function guardar(ev) {
    ev.preventDefault();
    setError(null);
    setExito(null);
    if (!nombre.trim()) return setError("El nombre de la zona es obligatorio.");
    startTransition(async () => {
      const r = await guardarZona({ zonaId: editando?.id, nombre });
      if (!r.ok) return setError(r.error);
      setExito(editando ? "Zona actualizada." : `Zona «${r.zona.nombre}» creada.`);
      setAbierto(false);
      router.refresh();
    });
  }

  function alternar(z) {
    setError(null);
    setExito(null);
    startTransition(async () => {
      const r = await cambiarEstadoZona({ zonaId: z.id, activa: !z.activa });
      if (!r.ok) return setError(r.error);
      setExito(
        !z.activa
          ? `Zona «${z.nombre}» activada.`
          : `Zona «${z.nombre}» desactivada. Ya no se puede asignar a técnicos ni órdenes nuevas.`
      );
      router.refresh();
    });
  }

  return (
    <Tarjeta
      titulo="Catálogo de zonas"
      descripcion="Crea, edita y desactiva las zonas de cobertura. El nombre no se puede repetir."
      icono="zonas"
      acciones={
        <button type="button" onClick={nueva} className={btn.chico}>
          <Icono nombre="mas" className="h-4 w-4" />
          Nueva zona
        </button>
      }
      sinRelleno
    >
      {abierto && (
        <form onSubmit={guardar} className="animar-entrada space-y-3 border-b border-slate-100 bg-slate-50/70 p-6">
          <div className="max-w-md">
            <Etiqueta htmlFor="nombre-zona" obligatorio>
              {editando ? "Nombre de la zona" : "Nombre de la nueva zona"}
            </Etiqueta>
            <input
              id="nombre-zona"
              value={nombre}
              maxLength={60}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej.: La Esperanza"
              className={campo(error)}
              autoFocus
            />
            <ErrorCampo>{error}</ErrorCampo>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={enviando} className={btn.primario}>
              {enviando ? "Guardando..." : editando ? "Guardar cambios" : "Crear zona"}
            </button>
            <button type="button" onClick={() => setAbierto(false)} disabled={enviando} className={btn.secundario}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {!abierto && error && (
        <div className="p-6 pb-0">
          <Aviso tipo="error">{error}</Aviso>
        </div>
      )}
      {exito && (
        <div className="p-6 pb-0">
          <Aviso tipo="exito">{exito}</Aviso>
        </div>
      )}

      {zonas.length === 0 ? (
        <Vacio icono="zonas" titulo="Aún no hay zonas">
          Crea la primera zona para poder asignarla a técnicos y órdenes.
        </Vacio>
      ) : (
        <Tabla columnas={["Zona", "Estado", "Técnicos", { texto: "", derecha: true }]}>
          {zonas.map((z) => (
            <tr key={z.id} className="transition hover:bg-slate-50">
              <td className="px-6 py-3.5 font-medium text-slate-900">{z.nombre}</td>
              <td className="px-6 py-3.5">
                <Insignia tono={z.activa ? "verde" : "gris"} punto>
                  {z.activa ? "Activa" : "Desactivada"}
                </Insignia>
              </td>
              <td className="px-6 py-3.5 tabular-nums text-slate-600">{tecnicosPorZona(z.id)}</td>
              <td className="px-6 py-3.5">
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => editar(z)} disabled={enviando} className={btn.chicoSecundario}>
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => alternar(z)}
                    disabled={enviando}
                    className={z.activa ? btn.peligroSuave : btn.chicoSecundario}
                  >
                    {z.activa ? "Desactivar" : "Activar"}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </Tabla>
      )}
    </Tarjeta>
  );
}
