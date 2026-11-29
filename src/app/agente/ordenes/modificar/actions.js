"use server";

// HU07 · Modificar orden.
// JOJO-209 · HU25 - Programar visita técnica.

import { revalidatePath } from "next/cache";
import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const MODIFICABLES = ["Pendiente", "Asignada"];
const TELEFONO_VALIDO = /^9[0-9]{8}$/;

// =========================================================
// Cargar los datos actuales de la orden.
// =========================================================

export async function cargarOrdenParaModificar(ordenId) {
  await requireRol("agente");

  if (!ordenId) {
    return {
      ok: false,
      error: "No se indicó la orden.",
    };
  }

  const supabase = await createClient();

  const { data: orden, error } = await supabase
    .from("ordenes")
    .select(`
      id,
      codigo,
      estado,
      direccion_atencion,
      telefono_contacto,
      horario_preferido,
      tecnico_id,
      fecha_visita,
      franja,
      averia:averias (
        codigo,
        descripcion,
        tipo:tipos_averia (nombre),
        cliente:clientes (nombre_completo)
      )
    `)
    .eq("id", ordenId)
    .maybeSingle();

  if (error) {
    console.error(
      "[modificar] cargar",
      error.code,
      error.message
    );

    return {
      ok: false,
      error: "No se pudo cargar la orden. Intenta nuevamente.",
    };
  }

  if (!orden) {
    return {
      ok: false,
      error: "La orden no existe.",
    };
  }

  return {
    ok: true,
    modificable: MODIFICABLES.includes(orden.estado),
    orden: {
      id: orden.id,
      codigo: orden.codigo,
      estado: orden.estado,
      direccion: orden.direccion_atencion,
      telefono: orden.telefono_contacto,
      horario: orden.horario_preferido,
      fechaVisita: orden.fecha_visita || "",
      fecha_visita: orden.fecha_visita,
      franja: orden.franja || "",
      conTecnico: Boolean(orden.tecnico_id),
      averia: orden.averia?.codigo,
      tipo: orden.averia?.tipo?.nombre,
      descripcion: orden.averia?.descripcion,
      cliente: orden.averia?.cliente?.nombre_completo,
    },
  };
}

// =========================================================
// Modificar datos y programación de la orden.
// =========================================================

export async function modificarOrden({
  ordenId,
  direccion,
  telefono,
  fechaVisita,
  franja,
} = {}) {
  await requireRol("agente");

  const dir = String(direccion || "").trim();
  const tel = String(telefono || "").replace(/\s+/g, "");

  const actualizarCita =
    fechaVisita !== undefined || franja !== undefined;

  if (!ordenId) {
    return {
      ok: false,
      error: "No se indicó la orden.",
    };
  }

  if (!dir) {
    return {
      ok: false,
      error: "La dirección de atención es obligatoria.",
      errores: {
        direccion: "La dirección de atención es obligatoria.",
      },
    };
  }

  const supabase = await createClient();

  // Consultar los valores actuales.
  const { data: actual, error: errorLectura } =
    await supabase
      .from("ordenes")
      .select(`
        id,
        codigo,
        estado,
        direccion_atencion,
        telefono_contacto,
        tecnico_id,
        fecha_visita,
        franja
      `)
      .eq("id", ordenId)
      .maybeSingle();

  if (errorLectura || !actual) {
    return {
      ok: false,
      error: "No se pudo leer la orden.",
    };
  }

  if (!MODIFICABLES.includes(actual.estado)) {
    return {
      ok: false,
      error: "Esta orden ya no puede modificarse",
    };
  }

  const fecha = actualizarCita
    ? fechaVisita || null
    : actual.fecha_visita;

  const turno = actualizarCita
    ? franja || null
    : actual.franja;

  const errores = {};

  // Validar el teléfono solamente si cambió.
  if (
    tel !== actual.telefono_contacto &&
    !TELEFONO_VALIDO.test(tel)
  ) {
    errores.telefono =
      "El teléfono debe tener 9 dígitos y empezar con 9.";
  }

  // Validar que fecha y franja estén completas.
  if (Boolean(fecha) !== Boolean(turno)) {
    errores.fechaVisita =
      "Elige la fecha y la franja de la visita.";
  }

  if (turno && !["Mañana", "Tarde"].includes(turno)) {
    errores.franja =
      "La franja debe ser Mañana o Tarde.";
  }

  // Validar fechas pasadas solo cuando la fecha cambia.
  if (fecha && fecha !== actual.fecha_visita) {
    const hoy = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Lima",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    if (fecha < hoy) {
      errores.fechaVisita =
        "La fecha de visita no puede ser anterior a hoy.";
    }
  }

  if (Object.keys(errores).length) {
    return {
      ok: false,
      error: Object.values(errores)[0],
      errores,
    };
  }

  const hayCambios =
    dir !== actual.direccion_atencion ||
    tel !== actual.telefono_contacto ||
    fecha !== actual.fecha_visita ||
    turno !== actual.franja;

  // Guardar sin cambios no genera historial.
  if (!hayCambios) {
    return {
      ok: true,
      codigo: actual.codigo,
      notificado: false,
      mensaje: "No hay cambios para guardar.",
    };
  }

  // Ejecutar la modificación mediante RPC.
  const { data: codigo, error } = await supabase.rpc(
    "modificar_orden",
    {
      p_orden_id: ordenId,
      p_direccion: dir,
      p_telefono: tel,
      p_fecha_visita: actualizarCita ? fecha : null,
      p_franja: actualizarCita ? turno : null,
      p_actualizar_cita: actualizarCita,
    }
  );

  if (error) {
    console.error(
      "[modificar] HU25",
      error.code,
      error.message
    );

    return {
      ok: false,
      error:
        error.code === "P0001"
          ? error.message
          : "No se pudo guardar la modificación. La orden conserva sus datos.",
    };
  }

  revalidatePath("/agente/ordenes");
  revalidatePath("/tecnico/mis-ordenes");
  revalidatePath("/cliente/mis-ordenes");
  revalidatePath(`/cliente/mis-ordenes/${ordenId}`);

  return {
    ok: true,
    codigo,
    mensaje: `Orden ${codigo} modificada correctamente.`,
  };
}
