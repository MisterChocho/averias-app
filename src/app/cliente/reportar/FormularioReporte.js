"use client";

// HU16 · Formulario para que el cliente reporte su avería en línea (JOJO-154 frontend).
import { useState, useTransition } from "react";
import Link from "next/link";
import { reportarAveria } from "./actions";
import Icono from "@/components/Icono";
import { Tarjeta, Aviso, Insignia, Etiqueta, ErrorCampo, btn, campo } from "@/components/ui";

export default function FormularioReporte({ tipos }) {
  const [tipoId, setTipoId] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [enviando, startTransition] = useTransition();

  const esOtro = tipos.find((t) => String(t.id) === String(tipoId))?.nombre === "Otro";

  function enviar(e) {
    e.preventDefault();
    setError(null);
    const er = {};
    if (!tipoId) er.tipo = "Elige el tipo de avería.";
    if (!descripcion.trim()) er.descripcion = "Describe la avería.";
    else if (esOtro && descripcion.trim().length < 15) er.descripcion = "Con «Otro», describe el problema con más detalle (mínimo 15 caracteres).";
    setErrores(er);
    if (Object.keys(er).length) return;

    startTransition(async () => {
      const r = await reportarAveria({ tipoId, descripcion });
      if (!r.ok) {
        if (r.errores) setErrores(r.errores);
        if (r.error) setError(r.error);
        return;
      }
      setResultado(r.averia);
    });
  }

  if (resultado) {
    return (
      <Tarjeta className="animar-entrada">
        <div className="flex flex-col items-center py-6 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
            <Icono nombre="checkCirculo" className="h-7 w-7" />
          </span>
          <p className="mt-5 text-lg font-semibold text-slate-900">Recibimos tu reporte</p>
          <p className="mt-1 text-sm text-slate-500">
            Código <span className="font-medium tabular-nums text-slate-700">{resultado.codigo}</span> ·{" "}
            <Insignia tono={resultado.estado === "No resuelta" ? "ambar" : "azul"} punto>
              {resultado.estado}
            </Insignia>
          </p>
          <p className="mt-3 max-w-md text-sm text-slate-500">
            Nuestro equipo continuará con la atención de tu avería. Podrás seguirla desde “Mis órdenes”.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/cliente/mis-ordenes" className={btn.primario}>
              <Icono nombre="ordenes" className="h-4 w-4" />
              Ir a mis órdenes
            </Link>
            <Link href="/cliente/autoatencion" className={btn.secundario}>
              Ver recomendaciones
            </Link>
          </div>
        </div>
      </Tarjeta>
    );
  }

  const tipo = tipos.find((t) => String(t.id) === String(tipoId));

  return (
    <form onSubmit={enviar} className="max-w-2xl space-y-6">
      <Tarjeta titulo="Cuéntanos tu problema" descripcion="Los campos con * son obligatorios." icono="averias">
        <div className="space-y-5">
          <div>
            <Etiqueta htmlFor="tipo" obligatorio>Tipo de problema</Etiqueta>
            <select id="tipo" value={tipoId} onChange={(e) => setTipoId(e.target.value)} className={campo(errores.tipo)}>
              <option value="">Selecciona una opción</option>
              {tipos.map((t) => (
                <option key={t.id} value={t.id}>{t.nombre}</option>
              ))}
            </select>
            <ErrorCampo>{errores.tipo}</ErrorCampo>
          </div>

          <div>
            <Etiqueta htmlFor="descripcion" obligatorio>Descripción</Etiqueta>
            <textarea
              id="descripcion"
              rows={5}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="¿Qué falla? ¿Desde cuándo? ¿Qué ya intentaste?"
              className={campo(errores.descripcion)}
            />
            <ErrorCampo>{errores.descripcion}</ErrorCampo>
          </div>

          {tipo && (
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              {esOtro
                ? "Cuéntanos con detalle qué ocurre (qué equipo, desde cuándo, qué ves). Un agente revisará tu caso y coordinará la atención."
                : tipo.requiere_tecnico
                ? "Este tipo de problema se atiende con una visita técnica."
                : "Antes de enviar, prueba las recomendaciones de Autoatención: podrían resolverlo."}
            </p>
          )}
        </div>
      </Tarjeta>

      {error && <Aviso tipo="error">{error}</Aviso>}

      <div className="flex justify-end gap-3">
        <Link href="/cliente/autoatencion" className={btn.secundario}>Ver recomendaciones</Link>
        <button type="submit" disabled={enviando} className={btn.primario}>
          {enviando ? "Enviando..." : "Enviar reporte"}
        </button>
      </div>
    </form>
  );
}