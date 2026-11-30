
-- =========================================================
-- JOJO-152 · HU16 - Reportar una avería en línea
-- =========================================================

begin;

-- Política de seguridad para el registro de averías.
drop policy if exists averias_cliente_insertar
on public.averias;

create policy averias_cliente_insertar
on public.averias
for insert
to authenticated
with check (
    public.rol_actual() = 'cliente'
    and cliente_id = public.mi_cliente_id()
    and canal = 'web'
    and agente_id is null
);

-- Permiso para generar el código automático de la avería.
grant usage on sequence public.seq_averia
to authenticated;

-- Función para registrar una avería desde la cuenta del cliente.
create or replace function public.registrar_averia_cliente(
    p_tipo_id int,
    p_descripcion text
)
returns json
language plpgsql
security invoker
set search_path = ''
as $$
declare
    v_cliente_id uuid;
    v_requiere_tecnico boolean;
    v_estado public.estado_averia;
    v_descripcion text;
    v_averia public.averias;

begin

    -- Validar el rol del usuario.
    if public.rol_actual() is distinct from 'cliente' then
        raise exception
            'Solo un cliente puede reportar una avería en línea.';
    end if;

    -- Obtener el cliente de la sesión.
    v_cliente_id := public.mi_cliente_id();

    if v_cliente_id is null then
        raise exception
            'Tu cuenta no está asociada a un cliente.';
    end if;

    -- Validar el tipo de avería.
    if p_tipo_id is null then
        raise exception 'Elige el tipo de avería.';
    end if;

    -- Limpiar y validar la descripción.
    v_descripcion := regexp_replace(
        coalesce(p_descripcion, ''),
        '^[[:space:]]+|[[:space:]]+$',
        '',
        'g'
    );

    if v_descripcion = '' then
        raise exception 'Describe la avería.';
    end if;

    -- Comprobar que el tipo existe y está activo.
    select requiere_tecnico
    into v_requiere_tecnico
    from public.tipos_averia
    where id = p_tipo_id
      and activo = true;

    if not found then
        raise exception
            'El tipo de avería elegido no está disponible.';
    end if;

    -- Determinar el estado inicial.
    if v_requiere_tecnico then
        v_estado := 'No resuelta';
    else
        v_estado := 'Reportada';
    end if;

    -- Registrar la avería.
    -- El código AV-xxxxxx se genera automáticamente
    -- mediante la secuencia public.seq_averia.
    insert into public.averias (
        cliente_id,
        tipo_averia_id,
        descripcion,
        estado,
        canal,
        agente_id,
        fecha_registro
    )
    values (
        v_cliente_id,
        p_tipo_id,
        v_descripcion,
        v_estado,
        'web',
        null,
        now()
    )
    returning *
    into v_averia;

    -- Devolver los datos del registro.
    return json_build_object(
        'id', v_averia.id,
        'codigo', v_averia.codigo,
        'estado', v_averia.estado
    );

end;
$$;

-- Permisos de ejecución.
revoke execute on function
    public.registrar_averia_cliente(int, text)
from public, anon;

grant execute on function
    public.registrar_averia_cliente(int, text)
to authenticated;

commit;
