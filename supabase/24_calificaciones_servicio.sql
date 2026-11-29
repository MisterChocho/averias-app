-- =========================================================
-- JOJO-173 · HU19 - Calificar el servicio recibido
-- =========================================================

begin;

-- Agregar la asociación directa con el cliente.
alter table public.calificaciones
add column if not exists cliente_id uuid
references public.clientes(id);

-- Completar el cliente de las calificaciones existentes.
update public.calificaciones c
set cliente_id = a.cliente_id
from public.ordenes o
join public.averias a
    on a.id = o.averia_id
where c.orden_id = o.id
  and c.cliente_id is null;

-- El cliente es obligatorio.
alter table public.calificaciones
alter column cliente_id set not null;

-- Limitar los comentarios a 500 caracteres.
alter table public.calificaciones
drop constraint if exists calificaciones_comentario_check;

alter table public.calificaciones
add constraint calificaciones_comentario_check
check (
    comentario is null
    or char_length(comentario) <= 500
);

-- Habilitar seguridad RLS.
alter table public.calificaciones
enable row level security;

-- =========================================================
-- Política de lectura.
-- El cliente ve sus calificaciones.
-- El personal puede consultarlas para sus reportes.
-- =========================================================

drop policy if exists calificaciones_ver
on public.calificaciones;

create policy calificaciones_ver
on public.calificaciones
for select
to authenticated
using (
    public.es_personal()
    or cliente_id = public.mi_cliente_id()
);

-- =========================================================
-- Política de registro.
-- Solo el cliente propietario de una orden cerrada.
-- =========================================================

drop policy if exists calificaciones_insertar
on public.calificaciones;

create policy calificaciones_insertar
on public.calificaciones
for insert
to authenticated
with check (
    public.rol_actual() = 'cliente'
    and cliente_id = public.mi_cliente_id()
    and exists (
        select 1
        from public.ordenes o
        join public.averias a
            on a.id = o.averia_id
        where o.id = calificaciones.orden_id
          and a.cliente_id = public.mi_cliente_id()
          and o.estado = 'Cerrada'
    )
);

-- Permitir únicamente lectura y registro.
grant select, insert
on public.calificaciones
to authenticated;

revoke update, delete, truncate
on public.calificaciones
from authenticated, anon;

-- =========================================================
-- Trigger de protección y compatibilidad.
-- Asigna automáticamente el cliente y la fecha.
-- =========================================================

create or replace function
public.preparar_calificacion_cliente()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin

    if public.rol_actual() = 'cliente' then
        new.cliente_id := public.mi_cliente_id();
        new.fecha := now();
    end if;

    new.comentario := nullif(
        regexp_replace(
            coalesce(new.comentario, ''),
            '^[[:space:]]+|[[:space:]]+$',
            '',
            'g'
        ),
        ''
    );

    return new;

end;
$$;

drop trigger if exists calificaciones_preparar
on public.calificaciones;

create trigger calificaciones_preparar
before insert on public.calificaciones
for each row
execute function public.preparar_calificacion_cliente();

-- =========================================================
-- Función principal para registrar una calificación.
-- =========================================================

create or replace function public.calificar_servicio(
    p_orden_id uuid,
    p_puntaje int,
    p_comentario text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_cliente_id uuid;
    v_orden public.ordenes;
    v_comentario text;
begin

    -- Validar el rol del usuario.
    if public.rol_actual() is distinct from 'cliente' then
        raise exception
            'Solo un cliente puede calificar el servicio.';
    end if;

    -- Obtener el cliente de la sesión.
    v_cliente_id := public.mi_cliente_id();

    if v_cliente_id is null then
        raise exception
            'Tu cuenta no está asociada a un cliente.';
    end if;

    -- Validar identificador.
    if p_orden_id is null then
        raise exception 'La orden no existe.';
    end if;

    -- Validar el puntaje.
    if p_puntaje is null
       or p_puntaje not between 1 and 5 then
        raise exception
            'Elige un puntaje del 1 al 5.';
    end if;

    -- Limpiar el comentario.
    v_comentario := nullif(
        regexp_replace(
            coalesce(p_comentario, ''),
            '^[[:space:]]+|[[:space:]]+$',
            '',
            'g'
        ),
        ''
    );

    -- Validar longitud del comentario.
    if char_length(v_comentario) > 500 then
        raise exception
            'El comentario no puede pasar de 500 caracteres.';
    end if;

    -- Consultar la orden del cliente.
    select o.*
    into v_orden
    from public.ordenes o
    join public.averias a
        on a.id = o.averia_id
    where o.id = p_orden_id
      and a.cliente_id = v_cliente_id;

    if not found then
        raise exception 'La orden no existe.';
    end if;

    -- Solo se califican órdenes cerradas.
    if v_orden.estado is distinct from 'Cerrada' then
        raise exception
            'Solo se puede calificar una orden cerrada.';
    end if;

    -- Comprobar si ya fue calificada.
    if exists (
        select 1
        from public.calificaciones c
        where c.orden_id = p_orden_id
    ) then
        raise exception
            'Ya calificaste este servicio.';
    end if;

    -- Registrar la calificación.
    insert into public.calificaciones (
        orden_id,
        cliente_id,
        puntaje,
        comentario,
        fecha
    )
    values (
        p_orden_id,
        v_cliente_id,
        p_puntaje,
        v_comentario,
        now()
    );

exception

    -- Evitar calificaciones duplicadas incluso
    -- si se envían desde dos pestañas simultáneamente.
    when unique_violation then
        raise exception
            'Ya calificaste este servicio.';

end;
$$;

-- Permisos de ejecución de la función.
revoke execute on function
    public.calificar_servicio(uuid, int, text)
from public, anon;

grant execute on function
    public.calificar_servicio(uuid, int, text)
to authenticated;

revoke execute on function
    public.preparar_calificacion_cliente()
from public, anon, authenticated;

commit;
