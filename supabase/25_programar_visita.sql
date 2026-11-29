-- =========================================================
-- JOJO-208 · HU25 - Programar visita técnica
-- =========================================================

begin;

-- =========================================================
-- 1. Agregar fecha de visita y franja horaria.
-- =========================================================

alter table public.ordenes
add column if not exists fecha_visita date;

alter table public.ordenes
add column if not exists franja text;

alter table public.ordenes
drop constraint if exists ordenes_franja_check;

alter table public.ordenes
add constraint ordenes_franja_check
check (
    franja is null
    or franja in ('Mañana', 'Tarde')
);

alter table public.ordenes
drop constraint if exists ordenes_cita_completa_check;

alter table public.ordenes
add constraint ordenes_cita_completa_check
check (
    (fecha_visita is null and franja is null)
    or
    (fecha_visita is not null and franja is not null)
);

-- =========================================================
-- 2. Crear historial de modificaciones (HU25 y HU29).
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

create index if not exists historial_orden_orden_idx
on public.historial_orden (orden_id, fecha desc);

alter table public.historial_orden
enable row level security;

drop policy if exists ho_ver
on public.historial_orden;

create policy ho_ver
on public.historial_orden
for select
to authenticated
using (public.es_personal());

grant select on public.historial_orden
to authenticated;

revoke insert, update, delete, truncate
on public.historial_orden
from authenticated, anon;

-- =========================================================
-- 3. Función de validación de la visita.
-- =========================================================

create or replace function public.validar_visita(
    p_fecha_visita date,
    p_franja text,
    p_fecha_anterior date default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin

    -- Fecha y franja deben ir juntas.
    if (p_fecha_visita is null)
       <> (p_franja is null) then

        raise exception
            'Elige la fecha y la franja de la visita.';

    end if;

    -- Validar la franja.
    if p_franja is not null
       and p_franja not in ('Mañana', 'Tarde') then

        raise exception
            'La franja debe ser Mañana o Tarde.';

    end if;

    -- Validar la fecha solamente si cambia.
    if p_fecha_visita is not null
       and p_fecha_visita is distinct from p_fecha_anterior
       and p_fecha_visita <
           (now() at time zone 'America/Lima')::date then

        raise exception
            'La fecha de visita no puede ser anterior a hoy.';

    end if;

end;
$$;

-- =========================================================
-- 4. Trigger de protección de la programación.
-- Impide modificar la cita directamente con otro rol.
-- =========================================================

create or replace function public.proteger_visita()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin

    if tg_op = 'INSERT' then

        if new.fecha_visita is not null
           or new.franja is not null then

            if public.rol_actual() is distinct from 'agente' then
                raise exception
                    'Solo un agente puede programar visitas.';
            end if;

            perform public.validar_visita(
                new.fecha_visita,
                new.franja,
                null
            );

            new.fecha_programada := new.fecha_visita;

        end if;

    elsif new.fecha_visita is distinct from old.fecha_visita
       or new.franja is distinct from old.franja then

        if public.rol_actual() is distinct from 'agente' then
            raise exception
                'Solo un agente puede programar visitas.';
        end if;

        if old.estado not in ('Pendiente', 'Asignada')
           or new.estado not in ('Pendiente', 'Asignada') then

            raise exception
                'Esta orden ya no puede modificarse';

        end if;

        perform public.validar_visita(
            new.fecha_visita,
            new.franja,
            old.fecha_visita
        );

        -- Mantener compatibilidad con las pantallas antiguas.
        new.fecha_programada := new.fecha_visita;

    end if;

    return new;

end;
$$;

drop trigger if exists ordenes_proteger_visita
on public.ordenes;

create trigger ordenes_proteger_visita
before insert or update on public.ordenes
for each row
execute function public.proteger_visita();

-- =========================================================
-- 5. Registrar automáticamente los cambios en el historial.
-- =========================================================

create or replace function public.registrar_historial_visita()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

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
            old.fecha_visita::text,
            new.fecha_visita::text,
            auth.uid(),
            now()
        );

    end if;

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
            auth.uid(),
            now()
        );

    end if;

    return new;

end;
$$;

drop trigger if exists ordenes_historial_visita
on public.ordenes;

create trigger ordenes_historial_visita
after update of fecha_visita, franja
on public.ordenes
for each row
execute function public.registrar_historial_visita();

-- =========================================================
-- 6. Actualizar registrar_orden de HU06.
-- Eliminar la firma anterior para evitar ambigüedades.
-- =========================================================

drop function if exists public.registrar_orden(
    uuid, text, text, text
);

drop function if exists public.registrar_orden(
    uuid, text, text, text, date, text
);

create or replace function public.registrar_orden(
    p_averia_id uuid,
    p_direccion text,
    p_telefono text,
    p_horario text default null,
    p_fecha_visita date default null,
    p_franja text default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_averia public.averias;
    v_activa text;
    v_codigo text;
begin

    if public.rol_actual() is distinct from 'agente' then
        raise exception
            'Solo un agente del call center puede registrar órdenes.';
    end if;

    select *
    into v_averia
    from public.averias
    where id = p_averia_id
    for update;

    if not found then
        raise exception 'La avería no existe.';
    end if;

    if v_averia.estado <> 'No resuelta' then
        raise exception
            'Solo se puede generar una orden desde una avería en estado "No resuelta" (estado actual: %).',
            v_averia.estado;
    end if;

    select codigo
    into v_activa
    from public.ordenes
    where averia_id = p_averia_id
      and estado in (
          'Pendiente',
          'Asignada',
          'En atención'
      )
    limit 1;

    if v_activa is not null then
        raise exception
            'Esta avería ya tiene una orden activa (%).',
            v_activa;
    end if;

    if coalesce(trim(p_direccion), '') = '' then
        raise exception
            'La dirección de atención es obligatoria.';
    end if;

    if coalesce(trim(p_telefono), '')
       !~ '^9[0-9]{8}$' then

        raise exception
            'El teléfono de contacto debe tener 9 dígitos y empezar con 9.';

    end if;

    -- HU25: validar la programación.
    perform public.validar_visita(
        p_fecha_visita,
        p_franja,
        null
    );

    insert into public.ordenes (
        averia_id,
        direccion_atencion,
        telefono_contacto,
        horario_preferido,
        fecha_visita,
        fecha_programada,
        franja,
        agente_id
    )
    values (
        p_averia_id,
        trim(p_direccion),
        trim(p_telefono),
        nullif(trim(coalesce(p_horario, '')), ''),
        p_fecha_visita,
        p_fecha_visita,
        p_franja,
        auth.uid()
    )
    returning codigo into v_codigo;

    return v_codigo;

end;
$$;

-- =========================================================
-- 7. Crear modificar_orden de HU07 y HU25.
-- =========================================================

create or replace function public.modificar_orden(
    p_orden_id uuid,
    p_direccion text,
    p_telefono text,
    p_fecha_visita date default null,
    p_franja text default null,
    p_actualizar_cita boolean default false
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_orden public.ordenes;
    v_fecha date;
    v_franja text;
begin

    if public.rol_actual() is distinct from 'agente' then
        raise exception
            'Solo un agente puede modificar órdenes.';
    end if;

    -- Bloquear la orden durante la modificación.
    select *
    into v_orden
    from public.ordenes
    where id = p_orden_id
    for update;

    if not found then
        raise exception 'La orden no existe.';
    end if;

    if v_orden.estado not in ('Pendiente', 'Asignada') then
        raise exception
            'Esta orden ya no puede modificarse';
    end if;

    if coalesce(trim(p_direccion), '') = '' then
        raise exception
            'La dirección de atención es obligatoria.';
    end if;

    if p_telefono is distinct from v_orden.telefono_contacto
       and coalesce(trim(p_telefono), '')
           !~ '^9[0-9]{8}$' then

        raise exception
            'El teléfono debe tener 9 dígitos y empezar con 9.';

    end if;

    -- Conservar la cita si el formulario antiguo
    -- todavía no envía los nuevos campos.
    if p_actualizar_cita
       or p_fecha_visita is not null
       or p_franja is not null then

        v_fecha := p_fecha_visita;
        v_franja := p_franja;

    else

        v_fecha := v_orden.fecha_visita;
        v_franja := v_orden.franja;

    end if;

    perform public.validar_visita(
        v_fecha,
        v_franja,
        v_orden.fecha_visita
    );

    -- Si nada cambió, no generar historial ni notificación.
    if trim(p_direccion)
           is not distinct from v_orden.direccion_atencion
       and trim(p_telefono)
           is not distinct from v_orden.telefono_contacto
       and v_fecha is not distinct from v_orden.fecha_visita
       and v_franja is not distinct from v_orden.franja then

        return v_orden.codigo;

    end if;

    -- Actualizar los datos de la orden.
    update public.ordenes
    set direccion_atencion = trim(p_direccion),
        telefono_contacto = trim(p_telefono),
        fecha_visita = v_fecha,
        franja = v_franja
    where id = p_orden_id;

    -- El trigger registra los cambios de fecha y franja.

    -- Conservar la notificación de HU07.
    if v_orden.tecnico_id is not null then

        insert into public.notificaciones (
            tecnico_id,
            orden_id,
            mensaje
        )
        values (
            v_orden.tecnico_id,
            v_orden.id,
            'La orden ' || v_orden.codigo ||
            ' fue modificada. Revisa los datos de atención.'
        );

    end if;

    return v_orden.codigo;

end;
$$;

-- =========================================================
-- 8. Permisos.
-- =========================================================

revoke execute on function
    public.registrar_orden(uuid, text, text, text, date, text)
from public, anon;

grant execute on function
    public.registrar_orden(uuid, text, text, text, date, text)
to authenticated;

revoke execute on function
    public.modificar_orden(uuid, text, text, date, text, boolean)
from public, anon;

grant execute on function
    public.modificar_orden(uuid, text, text, date, text, boolean)
to authenticated;

revoke execute on function
    public.validar_visita(date, text, date)
from public, anon;

grant execute on function
    public.validar_visita(date, text, date)
to authenticated;

revoke execute on function
    public.registrar_historial_visita()
from public, anon, authenticated;

revoke execute on function
    public.proteger_visita()
from public, anon, authenticated;

commit;