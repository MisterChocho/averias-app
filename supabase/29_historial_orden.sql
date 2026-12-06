-- =========================================================
-- JOJO-236 · HU29 - Historial de cambios de ordenes
-- Compatible con HU25 y HU27.
-- =========================================================

begin;

-- =========================================================
-- 1. Crear la tabla de historial si no existe.
-- =========================================================

create table if not exists public.historial_orden (
    id uuid primary key default gen_random_uuid(),

    orden_id uuid not null
        references public.ordenes(id),

    campo text not null,

    valor_anterior text,

    valor_nuevo text,

    usuario_id uuid
        references public.perfiles(id),

    fecha timestamptz not null default now(),

    motivo text
);

-- Completar la estructura si ya existe por HU25.

alter table public.historial_orden
add column if not exists motivo text;

alter table public.historial_orden
alter column usuario_id drop not null;

-- =========================================================
-- 2. Restricciones e indices.
-- =========================================================

alter table public.historial_orden
drop constraint if exists historial_orden_campo_check;

alter table public.historial_orden
add constraint historial_orden_campo_check
check (
    campo in (
        'Estado',
        'Técnico',
        'Fecha de visita',
        'Franja'
    )
);

create index if not exists historial_orden_orden_idx
on public.historial_orden (
    orden_id,
    fecha desc
);

-- =========================================================
-- 3. Configurar seguridad RLS.
-- =========================================================

alter table public.historial_orden
enable row level security;

drop policy if exists ho_ver
on public.historial_orden;

create policy ho_ver
on public.historial_orden
for select
to authenticated
using (
    public.rol_actual() = 'gerente'
);

-- Restringir la lectura aunque existan otras
-- politicas permisivas anteriores.

drop policy if exists ho_restringir_lectura
on public.historial_orden;

create policy ho_restringir_lectura
on public.historial_orden
as restrictive
for select
to authenticated
using (
    public.rol_actual() = 'gerente'
);

-- El historial solo se genera mediante el trigger.

drop policy if exists ho_insertar
on public.historial_orden;

revoke all privileges
on public.historial_orden
from public, anon, authenticated;

grant select
on public.historial_orden
to authenticated;

-- =========================================================
-- 4. Retirar el trigger anterior de HU25.
-- Evita duplicar el historial de fecha y franja.
-- =========================================================

drop trigger if exists ordenes_historial_visita
on public.ordenes;

drop trigger if exists ordenes_registrar_cambios
on public.ordenes;

-- Trigger de 28_historial_gerente.sql: duplicaba Estado y Técnico.
drop trigger if exists ordenes_historial_cambios
on public.ordenes;

-- =========================================================
-- 5. Funcion para registrar todos los cambios.
-- Se utiliza un nombre propio de HU29 para evitar
-- conflictos con funciones previamente creadas.
-- =========================================================

create or replace function
public.registrar_cambios_orden_hu29()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare

    v_usuario_id uuid;

    v_tecnico_anterior text;

    v_tecnico_nuevo text;

begin

    -- Identificar al usuario responsable.
    -- Si no existe una sesion, se registra NULL.

    v_usuario_id := auth.uid();

    -- =====================================================
    -- Registrar cambios de estado.
    -- =====================================================

    if old.estado is distinct from new.estado then

        insert into public.historial_orden (
            orden_id,
            campo,
            valor_anterior,
            valor_nuevo,
            usuario_id,
            fecha,
            motivo
        )
        values (
            new.id,
            'Estado',
            old.estado::text,
            new.estado::text,
            v_usuario_id,
            now(),

            case
                when new.estado::text = 'Cancelada'
                then new.motivo_cancelacion

                else null
            end
        );

    end if;

    -- =====================================================
    -- Registrar cambios de tecnico.
    -- =====================================================

    if old.tecnico_id is distinct from new.tecnico_id then

        -- Obtener el nombre del tecnico anterior.

        select t.nombre_completo
        into v_tecnico_anterior
        from public.tecnicos t
        where t.id = old.tecnico_id;

        -- Obtener el nombre del nuevo tecnico.

        select t.nombre_completo
        into v_tecnico_nuevo
        from public.tecnicos t
        where t.id = new.tecnico_id;

        insert into public.historial_orden (
            orden_id,
            campo,
            valor_anterior,
            valor_nuevo,
            usuario_id,
            fecha
        )
        values (
            new.id,
            'Técnico',

            coalesce(
                v_tecnico_anterior,
                'Sin técnico'
            ),

            coalesce(
                v_tecnico_nuevo,
                'Sin técnico'
            ),

            v_usuario_id,
            now()
        );

    end if;

    -- =====================================================
    -- Registrar cambios de fecha de visita.
    -- =====================================================

    if old.fecha_visita is distinct from new.fecha_visita then

        insert into public.historial_orden (
            orden_id,
            campo,
            valor_anterior,
            valor_nuevo,
            usuario_id,
            fecha
        )
        values (
            new.id,
            'Fecha de visita',

            to_char(
                old.fecha_visita,
                'DD/MM/YYYY'
            ),

            to_char(
                new.fecha_visita,
                'DD/MM/YYYY'
            ),

            v_usuario_id,
            now()
        );

    end if;

    -- =====================================================
    -- Registrar cambios de franja horaria.
    -- =====================================================

    if old.franja is distinct from new.franja then

        insert into public.historial_orden (
            orden_id,
            campo,
            valor_anterior,
            valor_nuevo,
            usuario_id,
            fecha
        )
        values (
            new.id,
            'Franja',
            old.franja,
            new.franja,
            v_usuario_id,
            now()
        );

    end if;

    return new;

end;
$$;

-- =========================================================
-- 6. Crear el disparador principal de HU29.
-- Solo actua cuando alguno de los cuatro campos cambia.
-- =========================================================

create trigger ordenes_registrar_cambios
after update
on public.ordenes
for each row
when (

    old.estado is distinct from new.estado

    or old.tecnico_id is distinct from new.tecnico_id

    or old.fecha_visita is distinct from new.fecha_visita

    or old.franja is distinct from new.franja

)
execute function public.registrar_cambios_orden_hu29();

-- =========================================================
-- 7. Proteger la funcion contra ejecuciones directas.
-- =========================================================

revoke execute on function
    public.registrar_cambios_orden_hu29()
from public, anon, authenticated;

-- =========================================================
-- 7.1 Registrar la creacion de la orden.
-- Guarda una fila inicial: Estado (sin valor anterior) -> estado
-- de creacion, con el usuario y la fecha. Solo actua al insertar.
-- =========================================================

create or replace function
public.registrar_creacion_orden_hu29()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    insert into public.historial_orden (
        orden_id,
        campo,
        valor_anterior,
        valor_nuevo,
        usuario_id,
        fecha
    )
    values (
        new.id,
        'Estado',
        null,
        new.estado::text,
        auth.uid(),
        now()
    );

    return new;

end;
$$;

revoke execute on function
    public.registrar_creacion_orden_hu29()
from public, anon, authenticated;

drop trigger if exists ordenes_registrar_creacion
on public.ordenes;

create trigger ordenes_registrar_creacion
after insert
on public.ordenes
for each row
execute function public.registrar_creacion_orden_hu29();

-- =========================================================
-- 8. Actualizar cache del esquema de Supabase.
-- =========================================================

notify pgrst, 'reload schema';

commit;