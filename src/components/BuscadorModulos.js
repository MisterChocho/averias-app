"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icono from "./Icono";

function normalizar(texto) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es");
}

export default function BuscadorModulos({ inicio, menu }) {
  const dialogo = useRef(null);
  const campo = useRef(null);
  const id = useId();
  const router = useRouter();
  const [consulta, setConsulta] = useState("");
  const [indice, setIndice] = useState(0);
  const terminos = normalizar(consulta).trim().split(/\s+/);
  const resultados = [{ href: inicio, label: "Inicio", icono: "inicio" }, ...menu]
    .filter(({ label, descripcion = "" }) => {
      const texto = normalizar(`${label} ${descripcion}`);
      return terminos.every((termino) => texto.includes(termino));
    });

  function abrir() {
    if (dialogo.current.open) return;
    setConsulta("");
    setIndice(0);
    dialogo.current.showModal();
    campo.current.focus();
  }

  useEffect(() => {
    function atajo(evento) {
      if (
        evento.defaultPrevented || evento.repeat ||
        !(evento.ctrlKey || evento.metaKey) || evento.altKey || evento.shiftKey ||
        evento.key.toLowerCase() !== "k"
      ) return;

      if (dialogo.current.open) {
        evento.preventDefault();
        dialogo.current.close();
        return;
      }
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return;

      evento.preventDefault();
      abrir();
    }

    window.addEventListener("keydown", atajo);
    return () => window.removeEventListener("keydown", atajo);
  }, []);

  function navegar(href) {
    dialogo.current.close();
    router.push(href);
  }

  function moverSeleccion(evento) {
    const direcciones = { ArrowDown: 1, ArrowUp: -1 };
    const direccion = direcciones[evento.key];
    if (!direccion || !resultados.length) return;

    evento.preventDefault();
    const siguiente = (indice + direccion + resultados.length) % resultados.length;
    setIndice(siguiente);
    document.getElementById(`${id}-opcion-${siguiente}`)?.scrollIntoView({ block: "nearest" });
  }

  function buscar(evento) {
    setConsulta(evento.target.value);
    setIndice(0);
  }

  function confirmar(evento) {
    evento.preventDefault();
    if (resultados[indice]) navegar(resultados[indice].href);
  }

  return (
    <>
      <button
        type="button"
        className="nexus-buscador-abrir"
        aria-label="Buscar módulo"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={abrir}
      >
        <Icono nombre="buscar" />
        <span>Buscar módulo</span>
        <kbd aria-hidden="true">Ctrl K</kbd>
      </button>

      <dialog
        ref={dialogo}
        className="nexus-buscador orsted-ventana"
        aria-labelledby={`${id}-titulo`}
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) evento.currentTarget.close();
        }}
        onKeyDown={(evento) => {
          if (evento.key === "Escape" && !evento.nativeEvent.isComposing) {
            evento.preventDefault();
            dialogo.current.close();
          }
        }}
      >
        <div className="nexus-buscador-cabecera">
          <h2 id={`${id}-titulo`}>Ir a un módulo</h2>
          <button type="button" aria-label="Cerrar buscador" onClick={() => dialogo.current.close()}>
            <Icono nombre="x" />
          </button>
        </div>

        <form onSubmit={confirmar} className="nexus-buscador-form">
          <label className="nexus-buscador-campo">
            <Icono nombre="buscar" />
            <span className="sr-only">Buscar módulo</span>
            <input
              ref={campo}
              type="search"
              role="combobox"
              autoComplete="off"
              placeholder="Escribe para filtrar"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls={`${id}-resultados`}
              aria-activedescendant={resultados[indice] ? `${id}-opcion-${indice}` : undefined}
              value={consulta}
              onChange={buscar}
              onKeyDown={moverSeleccion}
            />
          </label>

          <ul id={`${id}-resultados`} className="nexus-buscador-resultados" role="listbox" aria-label="Módulos disponibles en tu perfil">
            {resultados.map(({ href, label, descripcion, icono, pendiente }, posicion) => (
              <li key={href} role="presentation">
                <button
                  id={`${id}-opcion-${posicion}`}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={posicion === indice}
                  onPointerMove={() => setIndice(posicion)}
                  onClick={() => navegar(href)}
                >
                  <span className="nexus-buscador-icono"><Icono nombre={icono} /></span>
                  <span className="nexus-buscador-texto">
                    <strong>{label}</strong>
                    {descripcion && <small>{descripcion}</small>}
                    {pendiente && <small>En preparación</small>}
                  </span>
                  <Icono nombre="flecha" />
                </button>
              </li>
            ))}
          </ul>

          {!resultados.length && <p className="nexus-buscador-vacio" role="status">No hay módulos que coincidan.</p>}
        </form>
      </dialog>
    </>
  );
}
