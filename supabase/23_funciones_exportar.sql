-- =========================================================
-- JOJO-201 · HU23 - Exportar datos del embudo
-- Dependencias: HU20, HU21 y tablas existentes.
-- =========================================================

begin;

create or replace function public.exportar_averias(
    p_desde date,
    p_hasta date
)
returns table (
    orden_codigo text,
    cliente text,
    tipo text,
    zona text,
    tecnico text,
    horas_antes_orden numeric,
    horas_pendiente numeric,
    horas_asignada numeric,
    horas_atencion numeric,
    horas_total numeric,
    estado text,
    calificacion smallint
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin

    -- Validar que el usuario sea gerente.
    if public.rol_actual() is distinct from 'gerente' then
        raise exception
            'Solo el gerente puede exportar el reporte.';
    end if;

    -- Validar el rango de fechas.
    if p_desde is null or p_hasta is null then
        raise exception
            'Elige las dos fechas del rango.';
    end if;

    if p_desde > p_hasta then
        raise exception
            'La fecha inicial no puede ser posterior a la final.';
    end if;

    return query

    select
        e.orden_codigo,
        e.cliente,
        e.tipo,
        e.zona,
        e.tecnico,

        -- Horas desde el registro de la avería
        -- hasta la creación de la orden.
        round(
            extract(epoch from (
                o.fecha_registro - a.fecha_registro
            )) / 3600.0,
            1
        ),

        -- Horas en estado Pendiente.
        round(
            extract(epoch from (
                o.fecha_asignacion - o.fecha_registro
            )) / 3600.0,
            1
        ),

        -- Horas en estado Asignada.
        round(
            extract(epoch from (
                pa.primera - o.fecha_asignacion
            )) / 3600.0,
            1
        ),

        -- Horas en atención.
        round(
            extract(epoch from (
                o.fecha_cierre - pa.primera
            )) / 3600.0,
            1
        ),

        -- Horas totales hasta el cierre.
        round(
            extract(epoch from (
                o.fecha_cierre - a.fecha_registro
            )) / 3600.0,
            1
        ),

        -- Estado actual.
        coalesce(
            o.estado::text,
            a.estado::text
        ),

        -- Calificación de HU19.
        cal.puntaje

    -- Reutilizar las averías del embudo de HU20.
    from public.embudo_atencion(
        p_desde,
        p_hasta,
        null,
        null
    ) e

    inner join public.averias a
        on a.id = e.averia_id

    -- Obtener la orden más reciente.
    left join lateral (
        select
            o2.id,
            o2.codigo,
            o2.estado,
            o2.fecha_registro,
            o2.fecha_asignacion,
            o2.fecha_cierre
        from public.ordenes o2
        where o2.averia_id = a.id
        order by
            o2.fecha_registro desc,
            o2.codigo desc
        limit 1
    ) o on true

    -- Obtener la primera atención del técnico.
    left join lateral (
        select min(x.fecha) as primera
        from public.atenciones x
        where x.orden_id = o.id
    ) pa on true

    -- Obtener la calificación de la orden.
    left join public.calificaciones cal
        on cal.orden_id = o.id

    -- Excluir órdenes canceladas.
    where o.estado is distinct from 'Cancelada'

    -- Excluir averías no resueltas sin orden.
    and (
        o.id is not null
        or a.estado <> 'No resuelta'
    )

    order by
        e.fecha_registro,
        e.averia_codigo;

end;
$$;

-- Restringir el acceso a usuarios autenticados.
revoke execute on function
    public.exportar_averias(date, date)
from public, anon;

grant execute on function
    public.exportar_averias(date, date)
to authenticated;

commit;
