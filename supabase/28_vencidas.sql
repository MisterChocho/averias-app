-- =========================================================
-- JOJO-229 · HU28 - Ordenes vencidas en el embudo
-- Compatible con HU20, HU21 y HU23.
-- =========================================================

begin;

-- =========================================================
-- 1. Crear la tabla de parametros si no existe.
-- =========================================================

create table if not exists public.parametros (
    clave text primary key
        check (
            clave in (
                'meta_horas_solucion',
                'umbral_horas_vencida'
            )
        ),

    valor numeric not null
        check (valor > 0),

    actualizado_por uuid
        references public.perfiles(id),

    actualizado_el timestamptz
        not null default now()
);

-- =========================================================
-- 2. Configurar seguridad RLS.
-- =========================================================

alter table public.parametros
enable row level security;

drop policy if exists param_ver
on public.parametros;

create policy param_ver
on public.parametros
for select
to authenticated
using (public.es_personal());

grant select
on public.parametros
to authenticated;

revoke insert, update, delete, truncate
on public.parametros
from public, anon, authenticated;

-- =========================================================
-- 3. Validar el umbral directamente en la base de datos.
-- No afecta la meta de solucion de HU21.
-- =========================================================

create or replace function
public.validar_umbral_hu28()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin

    if new.clave = 'umbral_horas_vencida' then

        if new.valor is null
           or new.valor::text in (
               'NaN',
               'Infinity',
               '-Infinity'
           )
           or new.valor <= 0
           or new.valor <> trunc(new.valor) then

            raise exception
                'El umbral debe ser un número de horas mayor que cero.';

        end if;

    end if;

    return new;

end;
$$;

drop trigger if exists parametros_validar_umbral_hu28
on public.parametros;

create trigger parametros_validar_umbral_hu28
before insert or update
on public.parametros
for each row
execute function public.validar_umbral_hu28();

-- =========================================================
-- 4. Guardar el umbral de horas.
-- Reutilizar guardar_parametro de HU21.
-- =========================================================

create or replace function
public.guardar_umbral_hu28(
    p_horas numeric
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin

    -- Validar el rol.

    if public.rol_actual() is distinct from 'gerente' then

        raise exception
            'Solo el gerente puede cambiar el umbral.';

    end if;

    -- Validar que sea un entero positivo.

    if p_horas is null
       or p_horas::text in (
           'NaN',
           'Infinity',
           '-Infinity'
       )
       or p_horas <= 0
       or p_horas <> trunc(p_horas) then

        raise exception
            'El umbral debe ser un número de horas mayor que cero.';

    end if;

    -- Reutilizar la funcion existente de HU21.

    perform public.guardar_parametro(
        'umbral_horas_vencida',
        p_horas
    );

end;
$$;

-- =========================================================
-- 5. Ampliar el embudo sin reemplazar la funcion original.
-- =========================================================

create or replace function
public.embudo_atencion_hu28(
    p_desde date,
    p_hasta date,
    p_zona_id int,
    p_tipo_id int,
    p_solo_vencidas boolean default false
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
    v_umbral numeric;
    v_filas jsonb;
begin

    -- Validar el rol.

    if public.rol_actual() is distinct from 'gerente' then

        raise exception
            'Solo el gerente puede ver el embudo.';

    end if;

    -- Validar el rango de fechas.

    if p_desde is not null
       and p_hasta is not null
       and p_desde > p_hasta then

        raise exception
            'La fecha inicial no puede ser posterior a la final.';

    end if;

    -- Obtener el umbral configurado.

    select p.valor
    into v_umbral
    from public.parametros p
    where p.clave = 'umbral_horas_vencida'
      and p.valor > 0
      and p.valor = trunc(p.valor)
      and p.valor::text not in (
          'NaN',
          'Infinity',
          '-Infinity'
      );

    -- Reutilizar las etapas y filtros de HU20.

    with base as (

        select e.*
        from public.embudo_atencion(
            p_desde,
            p_hasta,
            p_zona_id,
            p_tipo_id
        ) e

        join public.averias a
            on a.id = e.averia_id

        -- Obtener la orden mas reciente.

        left join lateral (
            select o.id, o.estado
            from public.ordenes o
            where o.averia_id = e.averia_id
            order by
                o.fecha_registro desc,
                o.codigo desc
            limit 1
        ) ultima on true

        where e.etapa is not null

        -- Excluir ordenes canceladas.

        and ultima.estado::text
            is distinct from 'Cancelada'

        -- Excluir averias no resueltas sin orden.

        and not (
            a.estado::text = 'No resuelta'
            and ultima.id is null
        )

    ),

    calculadas as (

        select
            b.*,

            -- Calcular el tiempo abierto real.

            case

                when b.etapa = 'Cerrada/Resuelta'
                    then null::numeric

                else greatest(
                    0::numeric,
                    extract(
                        epoch from (
                            now() - b.fecha_registro
                        )
                    ) / 3600.0
                )

            end as horas_reales

        from base b

    ),

    marcadas as (

        select
            c.averia_id,
            c.averia_codigo,
            c.orden_codigo,
            c.etapa,
            c.cliente,
            c.tipo,
            c.zona,
            c.tecnico,
            c.fecha_registro,

            -- Mostrar las horas con un decimal.

            round(
                c.horas_reales,
                1
            ) as horas_abierta,

            -- Comparar las horas reales contra el umbral.

            coalesce(
                v_umbral is not null
                and c.horas_reales > v_umbral,
                false
            ) as vencida

        from calculadas c

    )

    -- Aplicar el filtro Solo vencidas.

    select coalesce(
        jsonb_agg(
            to_jsonb(m)
            order by
                m.fecha_registro,
                m.averia_codigo
        ),
        '[]'::jsonb
    )
    into v_filas
    from marcadas m
    where not coalesce(p_solo_vencidas, false)
       or m.vencida = true;

    -- Devolver el umbral y los resultados.

    return jsonb_build_object(
        'umbral', v_umbral,
        'filas', v_filas
    );

end;
$$;

-- =========================================================
-- 6. Permisos de ejecucion.
-- =========================================================

revoke execute on function
    public.guardar_umbral_hu28(numeric)
from public, anon;

grant execute on function
    public.guardar_umbral_hu28(numeric)
to authenticated;

revoke execute on function
    public.embudo_atencion_hu28(
        date, date, int, int, boolean
    )
from public, anon;

grant execute on function
    public.embudo_atencion_hu28(
        date, date, int, int, boolean
    )
to authenticated;

revoke execute on function
    public.validar_umbral_hu28()
from public, anon, authenticated;

-- =========================================================
-- 7. Actualizar cache de Supabase.
-- =========================================================

notify pgrst, 'reload schema';

commit;
