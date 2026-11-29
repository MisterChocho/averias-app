"use client";

import { useEffect, useRef, useState } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import Icono from "./Icono";

function IndicadorPendiente() {
  const { pending } = useLinkStatus();
  return pending ? <span className="navegacion-espera" aria-hidden="true" /> : null;
}

export default function NavegacionModulos({ inicio, menu }) {
  const ruta = usePathname();
  const [rutaAbierta, setRutaAbierta] = useState(null);
  const boton = useRef(null);
  const lista = useRef(null);
  const abierto = rutaAbierta !== null && rutaAbierta === ruta;
  const home = { href: inicio, label: "Inicio", icono: "inicio" };
  const seleccionado = menu.find(({ href }) => ruta === href || ruta?.startsWith(`${href}/`)) ?? home;
  const moduloActivo = seleccionado.href;

  useEffect(() => {
    const raiz = lista.current;
    const enlace = raiz.querySelector('[data-activo="true"]');
    if (!enlace) return;

    function ubicarIndicador() {
      if (!enlace.offsetHeight) return;
      raiz.style.setProperty("--nexus-modulo-y", `${enlace.offsetTop}px`);
      raiz.style.setProperty("--nexus-modulo-alto", `${enlace.offsetHeight}px`);
      raiz.dataset.riel = "activo";
    }

    ubicarIndicador();
    const observador = new ResizeObserver(ubicarIndicador);
    observador.observe(raiz);
    observador.observe(enlace);
    return () => observador.disconnect();
  }, [moduloActivo]);

  function cerrarConEscape(evento) {
    if (evento.key !== "Escape" || !abierto) return;
    setRutaAbierta(null);
    boton.current?.focus();
  }

  return (
    <nav className="navegacion-app" aria-label="Módulos" onKeyDown={cerrarConEscape}>
      <div className="navegacion-interior">
        <button
          ref={boton}
          type="button"
          className="navegacion-alternar"
          aria-label={`Menú de módulos · ${seleccionado.label}`}
          aria-expanded={abierto}
          aria-controls="menu-principal"
          onClick={() => setRutaAbierta(abierto ? null : ruta)}
        >
          <Icono nombre={seleccionado.icono} />
          <span>{seleccionado.label}</span>
          <Icono nombre={abierto ? "x" : "menu"} />
        </button>

        <ul ref={lista} id="menu-principal" className="navegacion-enlaces" data-abierto={abierto}>
          {[home, ...menu].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={ruta === item.href ? "page" : undefined}
                data-activo={moduloActivo === item.href}
                onClick={() => setRutaAbierta(null)}
              >
                <Icono nombre={item.icono} />
                <span>{item.label}</span>
                <IndicadorPendiente />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
