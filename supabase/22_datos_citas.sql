-- =========================================================
-- JOJO-166 · HU18 - Consultar fecha de atención
-- Datos de prueba para citas del cliente.
-- =========================================================

begin;

do $$
declare
    v_cliente_id uuid;
    v_tipo_id int;
    v_averia_id uuid;
    v_orden_id uuid;
    v_agente_id uuid;
    v_direccion text;
    v_telefono text;
    v_caso record;
begin

    -- Obtener el cliente de prueba.
    select c.id, c.direccion, c.telefono
    into v_cliente_id, v_direccion, v_telefono
    from public.clientes c
    join public.perfiles p on p.id = c.perfil_id
    where p.correo = 'cliente@demo.com';

    if v_cliente_id is null then
        raise exception
            'El cliente de prueba no está vinculado a una cuenta.';
    end if;

    -- Obtener un tipo de avería que requiere técnico.
    select id
    into v_tipo_id
    from public.tipos_averia
    where requiere_tecnico = true
      and activo = true
    order by id
    limit 1;

    if v_tipo_id is null then
        raise exception
            'No existen tipos de avería disponibles.';
    end if;

    -- Obtener el agente de prueba.
    select id
    into v_agente_id
    from public.perfiles
    where correo = 'agente@demo.com';

    -- Preparar los dos escenarios de prueba.
    for v_caso in
        select *
        from (
            values
                (
                    '[PRUEBA HU18] Orden con cita programada',
                    current_date + 3,
                    'Mañanas'
                ),
                (
                    '[PRUEBA HU18] Orden pendiente de programación',
                    null::date,
                    null::text
                )
        ) as casos(descripcion, fecha, horario)
    loop

        -- Buscar una avería de prueba existente.
        select id
        into v_averia_id
        from public.averias
        where cliente_id = v_cliente_id
          and descripcion = v_caso.descripcion
        order by id
        limit 1;

        -- Crear la avería si todavía no existe.
        if v_averia_id is null then
            insert into public.averias (
                cliente_id,
                tipo_averia_id,
                descripcion,
                estado,
                agente_id
            )
            values (
                v_cliente_id,
                v_tipo_id,
                v_caso.descripcion,
                'No resuelta',
                v_agente_id
            )
            returning id into v_averia_id;
        end if;

        -- Comprobar si ya existe una orden de prueba.
        select id
        into v_orden_id
        from public.ordenes
        where averia_id = v_averia_id
        limit 1;

        -- Crear la orden con su fecha correspondiente.
        if v_orden_id is null then
            insert into public.ordenes (
                averia_id,
                direccion_atencion,
                telefono_contacto,
                horario_preferido,
                fecha_programada,
                agente_id,
                estado
            )
            values (
                v_averia_id,
                v_direccion,
                v_telefono,
                v_caso.horario,
                v_caso.fecha,
                v_agente_id,
                'Pendiente'
            );
        end if;

    end loop;

end;
$$;

commit;
