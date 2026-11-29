import Link from "next/link";
import { MENUS } from "@/lib/menus";
import Icono from "./Icono";
import { Encabezado } from "./ui";

const PANELES = {
  agente: {
    titulo: "Mesa de atención",
    descripcion: "Encuentra al cliente, registra el incidente y coordina la orden de servicio.",
    principal: "/agente/clientes",
    tareas: "Atención al cliente",
  },
  gerente: {
    titulo: "Operaciones",
    descripcion: "Organiza la cobertura y la capacidad del equipo técnico.",
    principal: "/gerente/tecnicos",
    tareas: "Equipo y cobertura",
  },
  tecnico: {
    titulo: "Servicio en campo",
    descripcion: "Atiende tus órdenes asignadas y consulta el trabajo disponible en tu zona.",
    principal: "/tecnico/mis-ordenes",
    tareas: "Órdenes de servicio",
  },
  cliente: {
    titulo: "Soporte técnico",
    descripcion: "Reporta un problema con tu servicio o consulta el estado de una atención en curso.",
    principal: "/cliente/reportar",
    tareas: "¿Qué necesitas hacer?",
  },
};

export default function PanelRol({ perfil }) {
  const panel = PANELES[perfil.rol];
  const menu = MENUS[perfil.rol];
  const destacado = menu.find((item) => item.href === panel.principal);
  const tareas = menu.filter((item) => item !== destacado && !item.pendiente);
  if (destacado) tareas.unshift(destacado);
  const pendientes = menu.filter((item) => item.pendiente);

  return (
    <div className="panel-rol">
      <Encabezado titulo={panel.titulo} descripcion={panel.descripcion} />

      <div className="panel-contenido">
        <section aria-labelledby="panel-tareas">
          <h2 id="panel-tareas">{panel.tareas}</h2>
          <ul className="panel-lista">
            {tareas.map((item, indice) => (
              <li key={item.href} style={{ "--turno-tarea": Math.min(indice, 5) }}>
                <Link href={item.href} className="panel-tarea" data-principal={item === destacado}>
                  <Icono nombre={item.icono} className="panel-tarea-icono" />
                  <span className="panel-tarea-texto">
                    <span>{item.label}</span>
                    <span>{item.descripcion}</span>
                  </span>
                  <Icono nombre="flecha" className="panel-tarea-flecha" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {pendientes.length > 0 && (
          <section className="panel-pendientes" aria-labelledby="panel-pendientes">
            <h2 id="panel-pendientes">Indicadores y reportes <span>En preparación</span></h2>
            <ul>
              {pendientes.map(({ href, label }) => (
                <li key={href}><Link href={href}>{label}</Link></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
