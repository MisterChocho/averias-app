-- =========================================================
-- JOJO-215 · HU26 - Catálogo de zonas de cobertura
-- =========================================================

begin;

-- =========================================================
-- 1. Ampliar la tabla zonas.
-- =========================================================

alter table public.zonas
add column if not exists activa boolean not null default true;

alter table public.zonas
drop constraint if exists zonas_nombre_longitud_check;

alter table public.zonas
add constraint zonas_nombre_longitud_check
check (
    char_length(btrim(nombre)) between 1 and 60
);

create unique index if not exists zonas_nombre_unico_idx
on public.zonas (lower(btrim(nombre)));

-- =========================================================
-- 2. Asociar una zona a cada orden.
-- =========================================================

alter table public.ordenes
add column if not exists zona_id int
references public.zonas(id);

-- Retirar temporalmente el trigger para permitir
-- completar las zonas de las ordenes antiguas.

drop trigger if exists ordenes_proteger_zona
on public.ordenes;

update public.ordenes o
set zona_id = c.zona_id
from public.averias a
join public.clientes c
    on c.id = a.cliente_id
where o.averia_id = a.id
  and o.zona_id is null
  and c.zona_id is not null;

create index if not exists ordenes_zona_idx
on public.ordenes(zona_id);

-- =========================================================
-- 3. Seguridad RLS del catalogo.
-- =========================================================

alter table public.zonas
enable row level security;

drop policy if exists zonas_gerente
on public.zonas;

drop policy if exists zonas_gerente_insertar
on public.zonas;

create policy zonas_gerente_insertar
on public.zonas
for insert
to authenticated
with check (
    public.rol_actual() = 'gerente'
);

drop policy if exists zonas_gerente_editar
on public.zonas;

create policy zonas_gerente_editar
on public.zonas
for update
to authenticated
using (
    public.rol_actual() = 'gerente'
)
with check (
    public.rol_actual() = 'gerente'
);

grant select, insert, update
on public.zonas
to authenticated;

revoke delete, truncate
on public.zonas
from public, authenticated, anon;

-- Otorgar permisos sobre la secuencia existente
-- sin depender de su nombre.

do $$
declare
    v_secuencia text;
begin

    v_secuencia :=
        pg_get_serial_sequence('public.zonas', 'id');

    if v_secuencia is not null then

        execute format(
            'grant usage on sequence %s to authenticated',
            v_secuencia
        );

    end if;

end;
$$;

-- =========================================================
-- 4. Eliminar las firmas anteriores de las funciones RPC.
-- Correccion del error 42P13.
-- =========================================================

drop function if exists public.guardar_zona(int, text);

drop function if exists public.cambiar_estado_zona(int, boolean);

drop function if exists public.listar_ordenes_disponibles();

drop function if exists public.asignar_zonas_tecnico(uuid, int[]);

-- =========================================================
-- 5. Crear o editar una zona.
-- =========================================================

create function public.guardar_zona(
    p_zona_id int,
    p_nombre text
)
returns public.zonas
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_nombre text;
    v_zona public.zonas;
begin

    if public.rol_actual() is distinct from 'gerente' then
        raise exception
            'Solo el gerente puede administrar las zonas.';
    end if;

    v_nombre := regexp_replace(
        coalesce(p_nombre, ''),
        '^[[:space:]]+|[[:space:]]+$',
        '',
        'g'
    );

    if v_nombre = '' then
        raise exception
            'Escribe el nombre de la zona.';
    end if;

    if char_length(v_nombre) > 60 then
        raise exception
            'El nombre no puede pasar de 60 caracteres.';
    end if;

    if p_zona_id is null then

        insert into public.zonas (
            nombre,
            activa
        )
        values (
            v_nombre,
            true
        )
        returning * into v_zona;

    else

        update public.zonas
        set nombre = v_nombre
        where id = p_zona_id
        returning * into v_zona;

        if not found then
            raise exception 'La zona no existe.';
        end if;

    end if;

    return v_zona;

exception
    when unique_violation then
        raise exception
            'Ya existe una zona con ese nombre.';

end;
$$;

-- =========================================================
-- 6. Activar o desactivar una zona.
-- =========================================================

create function public.cambiar_estado_zona(
    p_zona_id int,
    p_activa boolean
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin

    if public.rol_actual() is distinct from 'gerente' then
        raise exception
            'Solo el gerente puede administrar las zonas.';
    end if;

    if p_activa is null then
        raise exception
            'Indica el estado de la zona.';
    end if;

    update public.zonas
    set activa = p_activa
    where id = p_zona_id;

    if not found then
        raise exception 'La zona no existe.';
    end if;

end;
$$;

-- =========================================================
-- 7. Guardar automaticamente la zona del cliente.
-- Compatible con HU06 y HU25.
-- =========================================================

create or replace function public.guardar_zona_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_zona_id int;
    v_activa boolean;
begin

    select c.zona_id
    into v_zona_id
    from public.averias a
    join public.clientes c
        on c.id = a.cliente_id
    where a.id = new.averia_id;

    if v_zona_id is null then
        raise exception
            'El cliente no tiene zona asignada.';
    end if;

    select z.activa
    into v_activa
    from public.zonas z
    where z.id = v_zona_id
    for share;

    if v_activa is distinct from true then
        raise exception
            'La zona del cliente está desactivada.';
    end if;

    new.zona_id := v_zona_id;

    return new;

end;
$$;

drop trigger if exists ordenes_guardar_zona
on public.ordenes;

create trigger ordenes_guardar_zona
before insert on public.ordenes
for each row
execute function public.guardar_zona_orden();

-- =========================================================
-- 8. Proteger la zona historica de una orden.
-- =========================================================

create or replace function public.proteger_zona_orden()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin

    if new.zona_id is distinct from old.zona_id then

        raise exception
            'No se puede modificar la zona registrada de la orden.';

    end if;

    return new;

end;
$$;

create trigger ordenes_proteger_zona
before update of zona_id on public.ordenes
for each row
execute function public.proteger_zona_orden();

-- =========================================================
-- 9. Impedir nuevas asignaciones de zonas inactivas.
-- =========================================================

create or replace function public.validar_zona_tecnico()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_zona public.zonas;
begin

    if tg_op = 'UPDATE' then

        if new.tecnico_id = old.tecnico_id
           and new.zona_id = old.zona_id then

            return new;

        end if;

    end if;

    if exists (
        select 1
        from public.tecnico_zonas tz
        where tz.tecnico_id = new.tecnico_id
          and tz.zona_id = new.zona_id
    ) then
        return new;
    end if;

    select *
    into v_zona
    from public.zonas
    where id = new.zona_id
    for share;

    if not found then
        raise exception 'La zona no existe.';
    end if;

    if not v_zona.activa then

        raise exception
            'La zona % está desactivada.',
            v_zona.nombre;

    end if;

    return new;

end;
$$;

drop trigger if exists tecnico_zonas_validar
on public.tecnico_zonas;

create trigger tecnico_zonas_validar
before insert or update on public.tecnico_zonas
for each row
execute function public.validar_zona_tecnico();

-- =========================================================
-- 10. Actualizar la validacion de cobertura de HU24.
-- No se elimina esta funcion porque puede tener
-- dependencias con las politicas RLS.
-- =========================================================

create or replace function public.orden_en_mi_zona(
    p_orden_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.ordenes o
        join public.tecnico_zonas tz
            on tz.zona_id = o.zona_id
        join public.tecnicos t
            on t.id = tz.tecnico_id
        where o.id = p_orden_id
          and t.perfil_id = auth.uid()
    );
$$;

-- =========================================================
-- 11. Proteger la asignacion directa de tecnicos.
-- =========================================================

create or replace function public.validar_cobertura_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

    if new.tecnico_id is null then
        return new;
    end if;

    if tg_op = 'UPDATE' then

        if new.tecnico_id is not distinct from old.tecnico_id then
            return new;
        end if;

    end if;

    if not exists (
        select 1
        from public.tecnico_zonas tz
        where tz.tecnico_id = new.tecnico_id
          and tz.zona_id = new.zona_id
    ) then

        raise exception
            'El técnico no tiene cobertura en la zona de esta orden.';

    end if;

    return new;

end;
$$;

-- El nombre del trigger garantiza que la zona
-- se guarde antes de validar la cobertura.

drop trigger if exists ordenes_validar_cobertura
on public.ordenes;

create trigger ordenes_validar_cobertura
before insert or update of tecnico_id
on public.ordenes
for each row
execute function public.validar_cobertura_orden();

-- =========================================================
-- 12. Actualizar el listado de ordenes disponibles.
-- =========================================================

create function public.listar_ordenes_disponibles()
returns json
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
    v_tec public.tecnicos;
    v_activas int;
    v_ordenes json;
begin

    if public.rol_actual() is distinct from 'tecnico' then

        raise exception
            'Solo un técnico puede ver las órdenes disponibles.';

    end if;

    select *
    into v_tec
    from public.tecnicos
    where perfil_id = auth.uid();

    if not found then

        raise exception
            'Tu usuario no está registrado como técnico. Pide al gerente que te dé de alta.';

    end if;

    if v_tec.estado <> 'Activo' then

        raise exception
            'Tu cuenta de técnico está inactiva. Pide al gerente que la active.';

    end if;

    v_activas :=
        public.ordenes_activas_tecnico(v_tec.id);

    select coalesce(
        json_agg(
            json_build_object(
                'id', o.id,
                'codigo', o.codigo,
                'direccion_atencion', o.direccion_atencion,
                'telefono_contacto', o.telefono_contacto,
                'horario_preferido', o.horario_preferido,
                'fecha_registro', o.fecha_registro,
                'averia_codigo', a.codigo,
                'tipo', ta.nombre,
                'descripcion', a.descripcion,
                'zona', z.nombre,
                'cliente', c.nombre_completo
            )
            order by o.fecha_registro
        ),
        '[]'::json
    )
    into v_ordenes
    from public.ordenes o
    join public.averias a
        on a.id = o.averia_id
    join public.clientes c
        on c.id = a.cliente_id
    join public.zonas z
        on z.id = o.zona_id
    join public.tipos_averia ta
        on ta.id = a.tipo_averia_id
    where o.estado = 'Pendiente'
      and o.tecnico_id is null
      and exists (
          select 1
          from public.tecnico_zonas tz
          where tz.tecnico_id = v_tec.id
            and tz.zona_id = o.zona_id
      );

    return json_build_object(
        'tecnico', json_build_object(
            'id', v_tec.id,
            'nombre_completo', v_tec.nombre_completo,
            'max_ordenes', v_tec.max_ordenes,
            'ordenes_activas', v_activas,
            'puede_autoasignarse',
                v_activas < v_tec.max_ordenes
        ),
        'ordenes', v_ordenes
    );

end;
$$;

-- =========================================================
-- 13. Actualizar la asignacion de zonas a tecnicos.
-- =========================================================

create function public.asignar_zonas_tecnico(
    p_tecnico_id uuid,
    p_zonas int[]
)
returns json
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_tecnico public.tecnicos;
    v_zonas int[];
    v_validas int;
    v_anterior text;
    v_nueva text;
    v_cambio boolean;
    v_fuera int;
    v_inactiva text;
begin

    if public.rol_actual() is distinct from 'gerente' then

        raise exception
            'Solo el gerente puede asignar zonas a un técnico.';

    end if;

    select coalesce(
        array_agg(distinct id),
        '{}'::int[]
    )
    into v_zonas
    from unnest(
        coalesce(p_zonas, '{}'::int[])
    ) as id
    where id is not null;

    if cardinality(v_zonas) = 0 then

        raise exception
            'Debes asignar al menos una zona al técnico.';

    end if;

    select count(*)::int
    into v_validas
    from public.zonas
    where id = any(v_zonas);

    if v_validas <> cardinality(v_zonas) then

        raise exception
            'Alguna de las zonas indicadas no existe.';

    end if;

    select *
    into v_tecnico
    from public.tecnicos
    where id = p_tecnico_id
    for update;

    if not found then
        raise exception 'El técnico no existe.';
    end if;

    -- Rechazar nuevas zonas inactivas.

    select z.nombre
    into v_inactiva
    from public.zonas z
    where z.id = any(v_zonas)
      and not z.activa
      and not exists (
          select 1
          from public.tecnico_zonas tz
          where tz.tecnico_id = p_tecnico_id
            and tz.zona_id = z.id
      )
    limit 1;

    if found then

        raise exception
            'La zona % está desactivada.',
            v_inactiva;

    end if;

    -- Obtener las zonas anteriores.

    select string_agg(
        z.nombre,
        ', ' order by z.nombre
    )
    into v_anterior
    from public.tecnico_zonas tz
    join public.zonas z
        on z.id = tz.zona_id
    where tz.tecnico_id = p_tecnico_id;

    -- Obtener las nuevas zonas.

    select string_agg(
        nombre,
        ', ' order by nombre
    )
    into v_nueva
    from public.zonas
    where id = any(v_zonas);

    -- Comparar identificadores.

    select (
        coalesce(
            array_agg(zona_id order by zona_id),
            '{}'::int[]
        )
        is distinct from
        array(
            select unnest(v_zonas)
            order by 1
        )
    )
    into v_cambio
    from public.tecnico_zonas
    where tecnico_id = p_tecnico_id;

    if v_cambio then

        -- Eliminar solamente las zonas retiradas.

        delete from public.tecnico_zonas
        where tecnico_id = p_tecnico_id
          and zona_id <> all(v_zonas);

        -- Insertar solamente las zonas nuevas.

        insert into public.tecnico_zonas (
            tecnico_id,
            zona_id
        )
        select p_tecnico_id, z
        from unnest(v_zonas) as z
        where not exists (
            select 1
            from public.tecnico_zonas tz
            where tz.tecnico_id = p_tecnico_id
              and tz.zona_id = z
        )
        on conflict do nothing;

        insert into public.historial_zonas (
            tecnico_id,
            zona_anterior,
            zona_nueva,
            autorizado_por
        )
        values (
            p_tecnico_id,
            v_anterior,
            v_nueva,
            auth.uid()
        );

    end if;

    -- Contar ordenes activas fuera de cobertura.

    select count(*)::int
    into v_fuera
    from public.ordenes o
    where o.tecnico_id = p_tecnico_id
      and o.estado in ('Asignada', 'En atención')
      and o.zona_id is not null
      and o.zona_id <> all(v_zonas);

    return json_build_object(
        'id', v_tecnico.id,
        'nombre_completo', v_tecnico.nombre_completo,
        'zona_ids', to_json(v_zonas),
        'anterior', v_anterior,
        'nueva', v_nueva,
        'cambio', v_cambio,
        'ordenes_fuera_de_zona', v_fuera
    );

end;
$$;

-- =========================================================
-- 14. Permisos de ejecucion.
-- =========================================================

revoke execute on function
    public.guardar_zona(int, text)
from public, anon;

grant execute on function
    public.guardar_zona(int, text)
to authenticated;

revoke execute on function
    public.cambiar_estado_zona(int, boolean)
from public, anon;

grant execute on function
    public.cambiar_estado_zona(int, boolean)
to authenticated;

revoke execute on function
    public.orden_en_mi_zona(uuid)
from public, anon;

grant execute on function
    public.orden_en_mi_zona(uuid)
to authenticated;

revoke execute on function
    public.asignar_zonas_tecnico(uuid, int[])
from public, anon;

grant execute on function
    public.asignar_zonas_tecnico(uuid, int[])
to authenticated;

revoke execute on function
    public.listar_ordenes_disponibles()
from public, anon;

grant execute on function
    public.listar_ordenes_disponibles()
to authenticated;

revoke execute on function
    public.guardar_zona_orden()
from public, anon, authenticated;

revoke execute on function
    public.proteger_zona_orden()
from public, anon, authenticated;

revoke execute on function
    public.validar_zona_tecnico()
from public, anon, authenticated;

revoke execute on function
    public.validar_cobertura_orden()
from public, anon, authenticated;

-- Actualizar la cache del esquema de PostgREST.
notify pgrst, 'reload schema';

commit;