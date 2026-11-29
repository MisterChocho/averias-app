// Se muestra si la cuenta existe en Supabase Auth pero no tiene fila en "perfiles".
import Icono from "@/components/Icono";
import MarcaOrsted from "@/components/MarcaOrsted";
import { Encabezado, Tarjeta, btn } from "@/components/ui";

export default function SinPerfil() {
  return (
    <main className="nexus-sesion">
      <div className="nexus-sesion-cuerpo">
        <MarcaOrsted className="nexus-sesion-marca" principal />
        <Encabezado titulo="Tu cuenta no tiene perfil" descripcion="Contacta a tu administrador para que configure tu acceso." />
        <Tarjeta>
          <form action="/auth/salir" method="post">
            <button className={btn.primario}>
              <Icono nombre="salir" className="h-4 w-4" />
              Cerrar sesión
            </button>
          </form>
        </Tarjeta>
      </div>
    </main>
  );
}
