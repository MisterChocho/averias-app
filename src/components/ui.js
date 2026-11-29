// Componentes visuales comunes del sistema. Úsenlos en todas las pantallas para que se vean iguales.
//   import { Encabezado, Tarjeta, Insignia, Aviso, Vacio, Avatar, btn, campo } from "@/components/ui";
import Link from "next/link";
import Icono from "./Icono";

// ---------- Clases de botones y campos ----------
const BTN_BASE =
  "nexus-boton inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold focus-visible:ring-2 focus-visible:ring-marca-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
export const btn = {
  primario: `${BTN_BASE} nexus-boton-principal px-4 py-2.5`,
  secundario: `${BTN_BASE} border border-slate-300 bg-white px-4 py-2.5 text-slate-700 shadow-sm hover:bg-slate-50`,
  peligro: `${BTN_BASE} bg-red-600 px-4 py-2.5 text-white shadow-sm hover:bg-red-700`,
  peligroSuave: `${BTN_BASE} border border-red-200 bg-white px-3 py-1.5 text-red-700 hover:bg-red-50`,
  chico: `${BTN_BASE} nexus-boton-principal px-3 py-1.5`,
  chicoSecundario: `${BTN_BASE} border border-slate-300 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-50`,
  enlace: "inline-flex items-center gap-1.5 text-sm font-medium text-marca-700 hover:text-marca-800",
};

export function campo(conError) {
  return `nexus-campo mt-1.5 block w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-4 ${
    conError
      ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-100"
      : "border-slate-300 focus:border-marca-500 focus:ring-marca-100"
  }`;
}

export function Etiqueta({ htmlFor, children, obligatorio, opcional }) {
  return (
    <label htmlFor={htmlFor} className="nexus-etiqueta block text-sm font-medium text-slate-700">
      {children}
      {obligatorio && <span className="ml-0.5 text-red-500">*</span>}
      {opcional && <span className="ml-1 font-normal text-slate-400">(opcional)</span>}
    </label>
  );
}

export function ErrorCampo({ children }) {
  if (!children) return null;
  return (
    <p className="nexus-error-campo mt-1.5 flex items-center gap-1 text-sm text-red-600">
      <Icono nombre="alerta" className="h-4 w-4" />
      {children}
    </p>
  );
}

// ---------- Estructura de página ----------
export function Encabezado({ titulo, descripcion, volver, acciones, etiqueta }) {
  return (
    <header className="nexus-portadilla encabezado-modulo">
      <div className="nexus-portadilla-texto">
        {volver && (
          <Link href={volver.href} className="nexus-volver">
            <Icono nombre="atras" className="h-4 w-4" />
            {volver.texto}
          </Link>
        )}
        {etiqueta && (
          <p className="nexus-portadilla-etiqueta">{etiqueta}</p>
        )}
        <h1>{titulo}</h1>
        {descripcion && <p className="nexus-portadilla-descripcion">{descripcion}</p>}
      </div>
      {acciones && <div className="nexus-portadilla-acciones">{acciones}</div>}
    </header>
  );
}

export function Tarjeta({ titulo, descripcion, icono, acciones, children, className = "", sinRelleno }) {
  return (
    <section className={`nexus-superficie ${className}`}>
      {(titulo || acciones) && (
        <header className="nexus-superficie-cabecera">
          <div className="flex min-w-0 items-start gap-3">
            {icono && (
              <span className="nexus-icono">
                <Icono nombre={icono} className="h-5 w-5" />
              </span>
            )}
            <div>
              {titulo && <h2 className="text-base font-bold tracking-tight text-tinta">{titulo}</h2>}
              {descripcion && <p className="mt-1 text-sm text-slate-600">{descripcion}</p>}
            </div>
          </div>
          {acciones}
        </header>
      )}
      <div className={sinRelleno ? "" : "p-4 sm:p-6"}>{children}</div>
    </section>
  );
}

export function PanelAnimado({ abierto, className = "", children }) {
  return (
    <div className="orsted-panel" data-abierto={abierto} inert={!abierto} aria-hidden={!abierto}>
      <div className="orsted-panel-recorte">
        <div className={className}>{children}</div>
      </div>
    </div>
  );
}

// ---------- Tablas ----------
export function Tabla({ columnas, children }) {
  return (
    <div className="nexus-tabla-scroll scroll-fino overflow-x-auto">
      <table className="nexus-tabla w-full text-left text-sm">
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th
                key={i}
                scope="col"
                className={`whitespace-nowrap px-6 py-3 text-xs font-semibold uppercase tracking-wide ${
                  c.derecha ? "text-right" : ""
                }`}
              >
                {c.texto === "" ? <span className="sr-only">Acciones</span> : (c.texto ?? c)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

// ---------- Indicadores ----------
const TONOS = {
  gris: "bg-slate-100 text-slate-700 ring-slate-500/20",
  azul: "bg-marca-50 text-marca-700 ring-marca-600/20",
  ambar: "bg-amber-50 text-amber-800 ring-amber-600/20",
  verde: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  violeta: "bg-violet-50 text-violet-700 ring-violet-600/20",
  rojo: "bg-red-50 text-red-700 ring-red-600/20",
};
const PUNTOS = {
  gris: "bg-slate-400",
  azul: "bg-marca-500",
  ambar: "bg-amber-500",
  verde: "bg-emerald-500",
  violeta: "bg-violet-500",
  rojo: "bg-red-500",
};

export function Insignia({ tono = "gris", punto, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONOS[tono]}`}
    >
      {punto && <span className={`h-1.5 w-1.5 rounded-full ${PUNTOS[tono]}`} />}
      {children}
    </span>
  );
}

const AVISOS = {
  exito: { clase: "border-emerald-200 bg-emerald-50 text-emerald-800", icono: "checkCirculo" },
  error: { clase: "border-red-200 bg-red-50 text-red-700", icono: "alerta" },
  alerta: { clase: "border-amber-200 bg-amber-50 text-amber-800", icono: "alerta" },
  info: { clase: "border-marca-200 bg-marca-50 text-marca-800", icono: "info" },
};

export function Aviso({ tipo = "info", titulo, children, acciones }) {
  const a = AVISOS[tipo];
  return (
    <div role={tipo === "error" ? "alert" : "status"} className={`nexus-aviso animar-entrada flex gap-3 rounded-xl border px-4 py-3 text-sm ${a.clase}`}>
      <Icono nombre={a.icono} className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        <div className={titulo ? "mt-0.5" : ""}>{children}</div>
        {acciones && <div className="mt-3 flex flex-wrap gap-2">{acciones}</div>}
      </div>
    </div>
  );
}

export function Vacio({ icono = "info", titulo, children }) {
  return (
    <div className="nexus-vacio flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="nexus-vacio-icono">
        <Icono nombre={icono} className="h-6 w-6" />
      </span>
      <p className="mt-4 text-base font-bold text-tinta">{titulo}</p>
      {children && <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">{children}</p>}
    </div>
  );
}

export function iniciales(nombre = "") {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function Avatar({ nombre, tamano = "md" }) {
  const t = tamano === "lg" ? "h-12 w-12 text-base" : tamano === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-marca-500 to-marca-700 font-semibold text-white ${t}`}>
      {iniciales(nombre)}
    </span>
  );
}

export function Dato({ etiqueta, valor, icono }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
        {icono && <Icono nombre={icono} className="h-3.5 w-3.5" />}
        {etiqueta}
      </dt>
      <dd className="mt-1 text-sm font-medium text-slate-900">{valor || "—"}</dd>
    </div>
  );
}

export function Metrica({ etiqueta, valor, tono = "gris", icono }) {
  const color = {
    gris: "text-slate-600 bg-slate-100",
    azul: "text-marca-600 bg-marca-50",
    ambar: "text-amber-600 bg-amber-50",
    verde: "text-emerald-600 bg-emerald-50",
    violeta: "text-violet-600 bg-violet-50",
    rojo: "text-red-600 bg-red-50",
  }[tono];
  return (
    <div className="nexus-metrica nexus-superficie flex items-center gap-4 p-4">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icono nombre={icono} className="h-5 w-5" />
      </span>
      <div>
        <p className="text-2xl font-bold leading-none tracking-tight text-tinta tabular-nums">{valor}</p>
        <p className="mt-1 text-xs font-medium text-slate-500">{etiqueta}</p>
      </div>
    </div>
  );
}
