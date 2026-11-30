"use client";

// Filtros de los módulos del gerente. Usa <Form> de Next: navega sin recargar la página
// y muestra el estado "Aplicando..." mientras llegan los datos.
import Form from "next/form";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import Icono from "@/components/Icono";
import { Etiqueta, btn, campo } from "@/components/ui";

function Aplicar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={btn.primario}>
      {pending ? <span className="gerencia-giro" aria-hidden="true" /> : <Icono nombre="buscar" className="h-4 w-4" />}
      {pending ? "Aplicando..." : "Aplicar filtros"}
    </button>
  );
}

export default function FiltrosGerencia({ accion, campos }) {
  return (
    <Form action={accion} className="gerencia-filtros">
      {campos.map((c) => (
        <div key={c.nombre}>
          <Etiqueta htmlFor={`f-${c.nombre}`}>{c.etiqueta}</Etiqueta>
          {c.tipo === "select" ? (
            <select id={`f-${c.nombre}`} name={c.nombre} defaultValue={c.valor ?? ""} className={campo(false)}>
              {c.sinTodos ? null : <option value="">{c.todos ?? "Todos"}</option>}
              {c.opciones.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.texto}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`f-${c.nombre}`}
              name={c.nombre}
              type={c.tipo}
              min={c.min}
              defaultValue={c.valor ?? ""}
              className={campo(false)}
            />
          )}
        </div>
      ))}
      <div className="gerencia-filtros-acciones">
        <Aplicar />
        <Link href={accion} className={btn.secundario}>
          Limpiar
        </Link>
      </div>
    </Form>
  );
}
