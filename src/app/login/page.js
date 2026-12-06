"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { iniciarSesion } from "./actions";
import Icono from "@/components/Icono";
import MarcaOrsted, { NOMBRE_MARCA } from "@/components/MarcaOrsted";

function permiteMovimiento(pointerType) {
  return pointerType === "mouse" && window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
}

function moverReflejo({ currentTarget, clientX, clientY, pointerType }) {
  if (!permiteMovimiento(pointerType)) return;

  const { left, top } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--luz-x", `${clientX - left}px`);
  currentTarget.style.setProperty("--luz-y", `${clientY - top}px`);
}

function moverAccion({ currentTarget, clientX, clientY, pointerType }) {
  if (!permiteMovimiento(pointerType)) return;

  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--accion-x", `${((clientX - left) / width - 0.5) * 10}px`);
  currentTarget.style.setProperty("--accion-y", `${((clientY - top) / height - 0.5) * 6}px`);
}

function centrarAccion({ currentTarget }) {
  currentTarget.style.removeProperty("--accion-x");
  currentTarget.style.removeProperty("--accion-y");
}

export default function LoginPage() {
  const [estado, accion, cargando] = useActionState(iniciarSesion, { error: null });
  const [claveVisible, setClaveVisible] = useState(false);
  const siguiente = useRef(null);

  useEffect(() => {
    if (siguiente.current) {
      siguiente.current.value = new URLSearchParams(window.location.search).get("siguiente") || "";
    }
  }, []);

  return (
    <main className="acceso">
      <div className="acceso-marca">
        <div className="acceso-portada" onPointerMove={moverReflejo}>
          <span className="acceso-senal" aria-hidden="true" />
          <span className="acceso-reflejo" aria-hidden="true" />
          <div className="acceso-portada-interior marco-ancho">
            <MarcaOrsted className="acceso-logotipo" principal />

            <div>
              <h1 className="acceso-titular">
                <span className="sr-only">Atención técnica</span>
                <span className="acceso-titular-linea" aria-hidden="true">Atención</span>
                <span className="acceso-titular-linea acceso-titular-acento" aria-hidden="true">
                  {Array.from("técnica", (letra, posicion) => (
                    <span key={posicion} style={{ "--separacion": posicion - 3 }}>{letra}</span>
                  ))}
                </span>
              </h1>
              <p className="acceso-bajada">Gestión de averías y órdenes de servicio.</p>
            </div>
          </div>
        </div>
      </div>

      <section className="acceso-panel" aria-labelledby="acceso-titulo">
        <div className="acceso-contenido">
          <div className="acceso-intro">
            <h2 id="acceso-titulo">Inicia sesión</h2>
            <p>Accede con tu cuenta de {NOMBRE_MARCA}.</p>
          </div>

          <div className="acceso-credenciales">
            <form action={accion} aria-busy={cargando} className="acceso-form">
              <input ref={siguiente} type="hidden" name="siguiente" defaultValue="" />
              <div>
                <label htmlFor="correo">Correo electrónico</label>
                <div className="acceso-campo">
                  <input id="correo" name="correo" type="email" autoComplete="username" required />
                </div>
              </div>

              <div>
                <label htmlFor="clave">Contraseña</label>
                <div className="acceso-campo">
                  <input
                    id="clave"
                    name="clave"
                    type={claveVisible ? "text" : "password"}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="acceso-ver-clave"
                    aria-controls="clave"
                    aria-label={claveVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    onClick={() => setClaveVisible((visible) => !visible)}
                  >
                    <Icono nombre={claveVisible ? "ojoCerrado" : "ojo"} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={cargando}
                className="acceso-ingresar"
                onPointerMove={moverAccion}
                onPointerLeave={centrarAccion}
              >
                <span className="acceso-accion">
                  {cargando ? "Ingresando…" : "Ingresar"}
                  {cargando ? <span className="acceso-espera" aria-hidden="true" /> : <Icono nombre="flecha" />}
                </span>
              </button>

              {estado?.error && (
                <p role="alert" className="acceso-error"><Icono nombre="alerta" />{estado.error}</p>
              )}
            </form>

            <p className="acceso-ayuda">¿Problemas de acceso? Contacta a tu administrador.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
