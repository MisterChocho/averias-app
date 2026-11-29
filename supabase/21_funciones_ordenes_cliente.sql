
-- =========================================================
-- JOJO-159 · HU17 - Consultar y gestionar mis órdenes
-- =========================================================

begin;

-- Política para consultar las órdenes del cliente.
drop policy if exists ordenes_cliente_ver
on public.ordenes;

create policy ordenes_cliente_ver
on public.ordenes
for select
to authenticated
using (
    public.rol_actual() = 'cliente'
    and exists (
        select 1
        from public.averias a
        where a.id = ordenes.averia_id
          and a.cliente_id = public.mi_cliente_id()
    )
);

-- Política para cancelar únicamente órdenes propias
-- que estén Pendientes o Asignadas.
drop policy if exists ordenes_cliente_cancelar
on public.ordenes;

create policy ordenes_cliente_cancelar
on public.ordenes
for update
to authenticated
using (
    public.rol_actual() = 'cliente'
    and estado in ('Pendiente', 'Asignada')
    and exists (
        select 1
        from public.averias a
        where a.id = ordenes.averia_id
          and a.cliente_id = public.mi_cliente_id()
    )
)
with check (
    public.rol_actual() = 'cliente'
    and estado = 'Cancelada'
    and cancelado_por = auth.uid()
    and fecha_cancelacion is not null
    and exists (
        select 1
        from public.averias a
        where a.id = ordenes.averia_id
          and a.cliente_id = public.mi_cliente_id()
    )
);

-- Impedir que el cliente modifique otros campos
-- de la orden durante la cancelación.
create or replace function public.validar_cancelacion_cliente()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
    if public.rol_actual() = 'cliente' then

        if old.estado not in ('Pendiente', 'Asignada')
           or new.estado is distinct from 'Cancelada' then
            raise exception
                'Esta orden no puede cancelarse en su estado actual.';
        end if;

        if (
            to_jsonb(new) - array[
                'estado',
                'motivo_cancelacion',
                'fecha_cancelacion',
                'cancelado_por'
            ]
        ) is distinct from (
            to_jsonb(old) - array[
                'estado',
                'motivo_cancelacion',
                'fecha_cancelacion',
                'cancelado_por'
            ]
        ) then
            raise exception
                'No puedes modificar los datos de esta orden.';
        end if;

        new.motivo_cancelacion := regexp_replace(
            coalesce(new.motivo_cancelacion, ''),
            '^[[:space:]]+|[[:space:]]+$',
            '',
            'g'
        );

        if new.motivo_cancelacion = '' then
            raise exception
                'Escribe el motivo de la cancelación.';
        end if;

        new.cancelado_por := auth.uid();
        new.fecha_cancelacion := now();

    end if;

    return new;
end;
$$;

drop trigger if exists ordenes_validar_cancelacion_cliente
on public.ordenes;

create trigger ordenes_validar_cancelacion_cliente
before update on public.ordenes
for each row
execute function public.validar_cancelacion_cliente();

-- Notificar automáticamente al técnico cuando
-- el cliente cancele una orden.
create or replace function public.notificar_cancelacion_cliente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if public.rol_actual() = 'cliente'
       and old.estado in ('Pendiente', 'Asignada')
       and new.estado = 'Cancelada'
       and old.tecnico_id is not null then

        insert into public.notificaciones (
            tecnico_id,
            orden_id,
            mensaje,
            leida
        )
        values (
            old.tecnico_id,
            new.id,
            'El cliente canceló la orden ' || new.codigo,
            false
        );

    end if;

    return new;
end;
$$;

drop trigger if exists ordenes_notificar_cancelacion_cliente
on public.ordenes;

create trigger ordenes_notificar_cancelacion_cliente
after update of estado on public.ordenes
for each row
execute function public.notificar_cancelacion_cliente();

-- Función principal para cancelar una orden.
create or replace function public.cancelar_orden_cliente(
    p_orden_id uuid,
    p_motivo text
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_cliente_id uuid;
    v_orden public.ordenes;
    v_motivo text;
begin

    -- Validar el rol.
    if public.rol_actual() is distinct from 'cliente' then
        raise exception
            'Solo un cliente puede cancelar sus órdenes.';
    end if;

    -- Obtener el cliente de la sesión.
    v_cliente_id := public.mi_cliente_id();

    if v_cliente_id is null then
        raise exception
            'Tu cuenta no está asociada a un cliente.';
    end if;

    -- Validar y limpiar el motivo.
    v_motivo := regexp_replace(
        coalesce(p_motivo, ''),
        '^[[:space:]]+|[[:space:]]+$',
        '',
        'g'
    );

    if v_motivo = '' then
        raise exception
            'Escribe el motivo de la cancelación.';
    end if;

    -- Consultar la orden y bloquear su fila.
    select o.*
    into v_orden
    from public.ordenes o
    inner join public.averias a
        on a.id = o.averia_id
    where o.id = p_orden_id
      and a.cliente_id = v_cliente_id
    for update of o;

    -- Validar propiedad y existencia.
    if not found then
        raise exception 'Esta orden no es tuya.';
    end if;

    -- Validar el estado actual.
    if v_orden.estado not in ('Pendiente', 'Asignada') then
        raise exception
            'Esta orden no puede cancelarse en su estado actual.';
    end if;

    -- Cancelar la orden.
    update public.ordenes
    set estado = 'Cancelada',
        motivo_cancelacion = v_motivo,
        fecha_cancelacion = now(),
        cancelado_por = auth.uid()
    where id = p_orden_id;

    if not found then
        raise exception
            'Esta orden no puede cancelarse en su estado actual.';
    end if;

    -- Los triggers registran el historial
    -- y notifican al técnico automáticamente.

    return v_orden.codigo;

end;
$$;

-- Permisos de ejecución de la función principal.
revoke execute on function
    public.cancelar_orden_cliente(uuid, text)
from public, anon;

grant execute on function
    public.cancelar_orden_cliente(uuid, text)
to authenticated;

-- Las funciones de los triggers no se exponen como RPC.
revoke execute on function
    public.validar_cancelacion_cliente()
from public, anon, authenticated;

revoke execute on function
    public.notificar_cancelacion_cliente()
from public, anon, authenticated;

commit;
