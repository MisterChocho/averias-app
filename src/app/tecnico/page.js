import { redirect } from "next/navigation";
import { requireRol } from "@/lib/auth";

// El técnico trabaja sobre sus órdenes: entra directo a «Mis órdenes».
export default async function TecnicoInicio() {
  await requireRol("tecnico");
  redirect("/tecnico/mis-ordenes");
}
