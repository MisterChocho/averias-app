"use server";

// =========================================================
// JOJO-237 · HU29 - Historial de cambios de ordenes
// =========================================================

import { requireRol } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const ERROR_CARGA =
  "No se pudo cargar el historial. Intenta nuevamente.";

// =========================================================
// Funciones auxiliares.
// =========================================================

// Obtener una relacion de Supabase.

function obtenerRelacion(valor) {
  if (Array.isArray(valor)) {
    return valor[0] ?? null;
  }

  return valor ?? null;
}

// Formatear las fechas antiguas registradas por HU25.

function formatearValor(campo, valor) {

  if (valor === null || valor === undefined) {
    return null;
  }

  if (
    campo === "Fecha de visita" &&
    /^\d{4}-\d{2}-\d{2}$/.test(valor)
  ) {

    const [anio, mes, dia] = valor.split("-");

    return `${dia}/${mes}/${anio}`;

  }

  return valor;
}

// Respuesta de error de carga.

function errorCarga(error) {

  console.error(
    "[HU29] Error al cargar historial:",
    error?.code,
    error?.message
  );

  return {
    ok: false,
    error: ERROR_CARGA,
    reintentar: true,
  };

}

// =========================================================
// Consultar el detalle y el historial de una orden.
// =========================================================

export async function cargarHistorialOrden(codigo) {

  // Validar sesion y rol del gerente.

  await requireRol("gerente");

  // Validar el codigo ingresado.

  const codigoOrden =
    typeof codigo === "string"
      ? codigo.trim().toUpperCase()
      : "";

  if (!codigoOrden) {

    return {
      ok: false,
      error: "Escribe el código de la orden.",
    };

  }

  try {

    const supabase = await createClient();

    // =====================================================
    // 1. Buscar la orden por su codigo.
    // =====================================================

    const {
      data: orden,
      error: errorOrden,
    } = await supabase

      .from("ordenes")

      .select(`
        id,
        codigo,
        estado,
        fecha_registro,
        fecha_visita,
        franja,
        motivo_cancelacion,
        tecnico:tecnicos (
          nombre_completo
        ),
        averia:averias (
          codigo,
          descripcion,
          cliente:clientes (
            nombre_completo
          ),
          tipo:tipos_averia (
            nombre
          )
        )
      `)

      .eq("codigo", codigoOrden)

      .maybeSingle();

    if (errorOrden) {
      return errorCarga(errorOrden);
    }

    // Orden inexistente.

    if (!orden) {

      return {
        ok: false,
        error: "No existe una orden con ese código.",
      };

    }

    // =====================================================
    // 2. Consultar todos los cambios de la orden.
    // Se pagina para evitar el limite de Supabase.
    // =====================================================

    const historialDatos = [];

    const TAMANO_PAGINA = 500;

    let inicio = 0;

    while (true) {

      const {
        data,
        error: errorHistorial,
      } = await supabase

        .from("historial_orden")

        .select(`
          id,
          campo,
          valor_anterior,
          valor_nuevo,
          usuario_id,
          fecha,
          motivo
        `)

        .eq("orden_id", orden.id)

        .order("fecha", {
          ascending: false,
        })

        .order("id", {
          ascending: false,
        })

        .range(
          inicio,
          inicio + TAMANO_PAGINA - 1
        );

      if (errorHistorial) {
        return errorCarga(errorHistorial);
      }

      if (!data || data.length === 0) {
        break;
      }

      historialDatos.push(...data);

      inicio += data.length;

    }

    // =====================================================
    // 3. Consultar los nombres de los usuarios responsables.
    // =====================================================

    const usuariosIds = [

      ...new Set(

        historialDatos

          .map((cambio) => cambio.usuario_id)

          .filter(Boolean)

      ),

    ];

    const usuarios = new Map();

    // Consultar los perfiles por bloques.

    const BLOQUE_USUARIOS = 100;

    for (
      let i = 0;
      i < usuariosIds.length;
      i += BLOQUE_USUARIOS
    ) {

      const ids = usuariosIds.slice(
        i,
        i + BLOQUE_USUARIOS
      );

      const {
        data: perfiles,
        error: errorUsuarios,
      } = await supabase

        .from("perfiles")

        .select("id, nombre_completo")

        .in("id", ids);

      if (errorUsuarios) {
        return errorCarga(errorUsuarios);
      }

      for (const perfil of perfiles || []) {

        usuarios.set(
          perfil.id,
          perfil.nombre_completo
        );

      }

    }

    // =====================================================
    // 4. Preparar los datos generales de la orden.
    // =====================================================

    const averia =
      obtenerRelacion(orden.averia);

    const cliente =
      obtenerRelacion(averia?.cliente);

    const tipo =
      obtenerRelacion(averia?.tipo);

    const tecnico =
      obtenerRelacion(orden.tecnico);

    const detalleOrden = {

      id: orden.id,

      codigo: orden.codigo,

      estado: orden.estado,

      fecha_registro: orden.fecha_registro,

      averia_codigo: averia?.codigo ?? null,

      descripcion: averia?.descripcion ?? null,

      cliente: cliente?.nombre_completo ?? null,

      tipo: tipo?.nombre ?? null,

      tecnico:
        tecnico?.nombre_completo ??
        "Sin técnico",

      fecha_visita:
        orden.fecha_visita ?? null,

      franja:
        orden.franja ?? null,

      motivo_cancelacion:
        orden.motivo_cancelacion ?? null,

    };

    // =====================================================
    // 5. Preparar el historial.
    // =====================================================

    const historial = historialDatos.map(

      (cambio) => ({

        id: cambio.id,

        campo: cambio.campo,

        valor_anterior: formatearValor(
          cambio.campo,
          cambio.valor_anterior
        ),

        valor_nuevo: formatearValor(
          cambio.campo,
          cambio.valor_nuevo
        ),

        usuario_id: cambio.usuario_id,

        usuario: cambio.usuario_id

          ? usuarios.get(cambio.usuario_id) ||
            "Usuario no disponible"

          : "Sistema",

        fecha: cambio.fecha,

        motivo: cambio.motivo ?? null,

      })

    );

    // =====================================================
    // 6. Devolver el resultado al frontend.
    // =====================================================

    return {

      ok: true,

      orden: detalleOrden,

      historial,

      totalCambios: historial.length,

      aviso: historial.length === 0

        ? "Esta orden no tiene cambios registrados."

        : null,

    };

  } catch (error) {

    return errorCarga(error);

  }

}