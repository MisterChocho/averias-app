-- =========================================================
-- JOJO-222 · HU27 - Avisos al cliente
-- =========================================================

begin;

-- =========================================================
-- 1. Crear la tabla de avisos.
-- =========================================================

create table if not exists public.avisos_cliente (
    id uuid primary key default gen_random_uuid(),

    cliente_id uuid not null
        references public.clientes(id),

    orden_id uuid not null
        references public.ordenes(id),

    estado_nuevo text not null,

    mensaje text not null,

    fecha timestamptz not null default now(),

    constraint avisos_cliente_estado_check
    check (
        estado_nuevo in (
            'Asignada',
            'En atención',
            'Cerrada',
            'Cancelada'
        )
    )
);

-- =========================================================
-- 2. Crear indices para optimizar las consultas.
-- =========================================================

create index if not exists avisos_cliente_fecha_idx
on public.avisos_cliente (
    cliente_id,
    fecha desc
);

create index if not exists avisos_cliente_orden_idx
on public.avisos_cliente (
    orden_id
);

-- =========================================================
-- 3. Seguridad RLS.
-- =========================================================

alter table public.avisos_cliente
enable row level security;

drop policy if exists avisos_ver
on public.avisos_cliente;

create policy avisos_ver
on public.avisos_cliente
for select
to authenticated
using (
    public.rol_actual() = 'cliente'
    and cliente_id = public.mi_cliente_id()
);

-- Proteccion adicional ante otras politicas permisivas.

drop policy if exists avisos_restringir_lectura
on public.avisos_cliente;

create policy avisos_restringir_lectura
on public.avisos_cliente
as restrictive
for select
to authenticated
using (
    public.rol_actual() = 'cliente'
    and cliente_id = public.mi_cliente_id()
);

-- Eliminar la politica de insercion directa, si existe.
-- Los avisos se generan exclusivamente mediante el trigger.

drop policy if exists avisos_insertar
on public.avisos_cliente;

revoke all privileges
on public.avisos_cliente
from public, anon, authenticated;

grant select
on public.avisos_cliente
to authenticated;

-- =========================================================
-- 4. Funcion para generar avisos automaticamente.
-- =========================================================

create or replace function
public.avisar_cambio_estado_hu27()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_cliente_id uuid;
    v_mensaje text;
begin

    -- No generar avisos si el estado no cambio.

    if old.estado is not distinct from new.estado then
        return new;
    end if;

    -- Solo generar avisos para estados relevantes.

    if new.estado::text not in (
        'Asignada',
        'En atención',
        'Cerrada',
        'Cancelada'
    ) then
        return new;
    end if;

    -- Obtener el cliente propietario de la orden.

    select a.cliente_id
    into v_cliente_id
    from public.averias a
    where a.id = new.averia_id;

    if v_cliente_id is null then

        raise exception
            'No se pudo identificar al cliente de la orden.';

    end if;

    -- Construir el mensaje del aviso.

    v_mensaje :=
        'Tu orden ' || new.codigo ||
        ' ahora está «' || new.estado::text || '».';

    -- Registrar el aviso.

    insert into public.avisos_cliente (
        cliente_id,
        orden_id,
        estado_nuevo,
        mensaje,
        fecha
    )
    values (
        v_cliente_id,
        new.id,
        new.estado::text,
        v_mensaje,
        now()
    );

    return new;

end;
$$;

-- =========================================================
-- 5. Crear el disparador de cambios de estado.
-- =========================================================

drop trigger if exists ordenes_avisar_cliente
on public.ordenes;

create trigger ordenes_avisar_cliente
after update of estado
on public.ordenes
for each row
when (
    old.estado is distinct from new.estado
)
execute function public.avisar_cambio_estado_hu27();

-- =========================================================
-- 6. Proteger la funcion contra ejecuciones directas.
-- =========================================================

revoke execute on function
    public.avisar_cambio_estado_hu27()
from public, anon, authenticated;

-- =========================================================
-- 7. Actualizar la cache del esquema.
-- =========================================================

notify pgrst, 'reload schema';

commit;