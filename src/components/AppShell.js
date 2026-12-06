import Link from "next/link";
import { ROLES } from "@/lib/auth";
import { MENUS } from "@/lib/menus";
import MarcaOrsted, { ACTIVIDAD_MARCA, NOMBRE_MARCA } from "./MarcaOrsted";
import NavegacionModulos from "./NavegacionModulos";
import Icono from "./Icono";
import ContenidoNexus from "./ContenidoNexus";
import BuscadorModulos from "./BuscadorModulos";

export default function AppShell({ perfil, children }) {
  const menu = MENUS[perfil.rol] || [];
  const inicio = `/${perfil.rol}`;
  const nombre = perfil.nombre_completo || perfil.correo;

  return (
    <div className="marco-app">
      <a className="salto-contenido" href="#contenido">Ir al contenido</a>

      <header className="barra-app">
        <span className="nexus-lectura" aria-hidden="true" />
        <div className="barra-app-superior marco-ancho">
          <Link href={inicio} aria-label={`${NOMBRE_MARCA} ${ACTIVIDAD_MARCA}, inicio`} className="barra-marca">
            <MarcaOrsted />
          </Link>
          <div className="barra-cuenta">
            <p>{nombre}</p>
            <p>{ROLES[perfil.rol]}</p>
          </div>
          {menu.length > 5 && <BuscadorModulos inicio={inicio} menu={menu} />}
          <form action="/auth/salir" method="post">
            <button className="barra-salir" aria-label="Cerrar sesión">
              <Icono nombre="salir" />
              <span>Salir</span>
            </button>
          </form>
        </div>
      </header>

      <div className="marco-cuerpo">
        <NavegacionModulos inicio={inicio} menu={menu} />
        <ContenidoNexus>{children}</ContenidoNexus>
      </div>
    </div>
  );
}
