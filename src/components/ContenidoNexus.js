"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const ELEMENTOS_PENDIENTES =
  ":is(.nexus-superficie-cabecera, .nexus-tabla, .nexus-metrica, .nexus-etapas, .nexus-progreso, .nexus-adjuntos):not([data-nexus-visible])";
const SUPERFICIES_ILUMINADAS = ".nexus-superficie, .nexus-portadilla, .panel-tarea";

export default function ContenidoNexus({ children }) {
  const ruta = usePathname();
  const raiz = useRef(null);

  useEffect(() => {
    const contenido = raiz.current;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;

    const visible = new IntersectionObserver((entradas) => {
      for (const { target, isIntersecting } of entradas) {
        if (!isIntersecting) continue;
        target.dataset.nexusVisible = "";
        visible.unobserve(target);
      }
    }, { rootMargin: "0px 0px -18px" });

    function recorrerPendientes(nodo, actualizar) {
      if (nodo.nodeType !== Node.ELEMENT_NODE) return;
      if (nodo.matches(ELEMENTOS_PENDIENTES)) actualizar(nodo);
      nodo.querySelectorAll(ELEMENTOS_PENDIENTES).forEach(actualizar);
    }

    function observar(elemento) {
      if (contenido.contains(elemento)) visible.observe(elemento);
    }

    function dejarDeObservar(elemento) {
      if (!contenido.contains(elemento)) visible.unobserve(elemento);
    }

    recorrerPendientes(contenido, observar);
    const cambios = new MutationObserver((registros) => {
      for (const { addedNodes, removedNodes } of registros) {
        for (const nodo of removedNodes) recorrerPendientes(nodo, dejarDeObservar);
        for (const nodo of addedNodes) recorrerPendientes(nodo, observar);
      }
    });
    cambios.observe(contenido, { childList: true, subtree: true });
    return () => {
      cambios.disconnect();
      visible.disconnect();
    };
  }, []);

  useEffect(() => {
    const contenido = raiz.current;
    const precision = window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)");
    let fotograma = null;
    let puntero;

    function mover(evento) {
      if (evento.pointerType !== "mouse" || !precision.matches) return;
      puntero = evento;
      if (fotograma !== null) return;

      fotograma = requestAnimationFrame(() => {
        fotograma = null;
        const { target, clientX, clientY } = puntero;
        const superficie = target.closest?.(SUPERFICIES_ILUMINADAS);
        if (!superficie || !contenido.contains(superficie)) return;

        const { left, top, width, height } = superficie.getBoundingClientRect();
        if (!width || !height) return;

        const x = clientX - left;
        const y = clientY - top;
        superficie.style.setProperty("--nexus-luz-x", `${x}px`);
        superficie.style.setProperty("--nexus-luz-y", `${y}px`);
        if (superficie.matches(".nexus-portadilla")) {
          superficie.style.setProperty("--nexus-onda-x", `${(x / width - 0.5) * 13}px`);
          superficie.style.setProperty("--nexus-onda-y", `${(y / height - 0.5) * 8}px`);
        }
      });
    }

    contenido.addEventListener("pointermove", mover, { passive: true });
    return () => {
      contenido.removeEventListener("pointermove", mover);
      if (fotograma !== null) cancelAnimationFrame(fotograma);
    };
  }, []);

  return (
    <main ref={raiz} id="contenido" tabIndex={-1} className="contenido-app">
      <span key={ruta} className="nexus-ruta" aria-hidden="true" />
      {children}
    </main>
  );
}
