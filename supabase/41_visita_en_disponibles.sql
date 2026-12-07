-- Órdenes disponibles: el técnico ve la fecha y la franja de la visita que pidió el cliente
-- y se le avisa cuando esa visita cruza con una orden que ya tiene.
-- Ejecutar en el SQL Editor de Supabase, después del script 40 (se puede volver a ejecutar sin problema).
begin;

create or replace function public.listar_ordenes_disponibles()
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
                'cliente', c.nombre_completo,
                'fecha_visita', o.fecha_visita,
                'franja', o.franja,
                'choque', (
                    select o2.codigo
                    from public.ordenes o2
                    where o2.tecnico_id = v_tec.id
                      and o2.estado in ('Asignada', 'En atención')
                      and o.fecha_visita is not null
                      and o2.fecha_visita = o.fecha_visita
                      and o2.franja = o.franja
                    limit 1
                )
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

revoke execute on function public.listar_ordenes_disponibles() from public, anon;
grant execute on function public.listar_ordenes_disponibles() to authenticated;

commit;
