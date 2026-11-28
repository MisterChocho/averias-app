-- =====================================================================
-- HU20 · Visualizar embudo de atención
-- JOJO-180 Crear Base de Datos
-- Ejecutar UNA vez en Supabase > SQL Editor, después de 01 a 14.
-- Es seguro volver a ejecutarlo (usa "create or replace").
-- =====================================================================

create or replace function public.embudo_atencion(
  p_desde   date,
  p_hasta   date,
  p_zona_id int,
  p_tipo_id int
)
returns table (
  averia_id      uuid,
  averia_codigo  text,
  orden_codigo   text,
  etapa          text,
  cliente        text,
  tipo           text,
  zona           text,
  tecnico        text,
  fecha_registro timestamptz
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if public.rol_actual() is distinct from 'gerente' then
    raise exception 'Solo el gerente puede ver el embudo.';
  end if;

  if p_desde is not null and p_hasta is not null and p_desde > p_hasta then
    raise exception 'La fecha inicial no puede ser posterior a la final.';
  end if;

  return query
  select x.averia_id, x.averia_codigo, x.orden_codigo, x.etapa,
         x.cliente, x.tipo, x.zona, x.tecnico, x.fecha_registro
  from (
    select
      a.id              as averia_id,
      a.codigo          as averia_codigo,
      o.codigo          as orden_codigo,
      case
        when a.estado = 'Resuelta' then 'Cerrada/Resuelta'
        when o.id is not null then
          case o.estado
            when 'Pendiente'   then 'Pendiente'
            when 'Asignada'    then 'Asignada'
            when 'En atención' then 'En atención'
            when 'Cerrada'     then 'Cerrada/Resuelta'
            else null                                    -- «Cancelada»: sin etapa
          end
        else
          case a.estado
            when 'Reportada'      then 'Reportada'
            when 'En diagnóstico' then 'En diagnóstico'
            else null                                    -- «No resuelta» sin orden: sin etapa
          end
      end               as etapa,
      c.nombre_completo as cliente,
      ta.nombre         as tipo,
      z.nombre          as zona,
      t.nombre_completo as tecnico,
      a.fecha_registro  as fecha_registro
    from public.averias a
    join public.clientes c       on c.id  = a.cliente_id
    join public.tipos_averia ta  on ta.id = a.tipo_averia_id
    left join public.zonas z     on z.id  = c.zona_id
    left join lateral (
      select o2.id, o2.codigo, o2.estado, o2.tecnico_id
      from public.ordenes o2
      where o2.averia_id = a.id
      order by o2.fecha_registro desc, o2.codigo desc
      limit 1
    ) o on true
    left join public.tecnicos t  on t.id = o.tecnico_id
    where (p_desde   is null or (a.fecha_registro at time zone 'America/Lima')::date >= p_desde)
      and (p_hasta   is null or (a.fecha_registro at time zone 'America/Lima')::date <= p_hasta)
      and (p_zona_id is null or c.zona_id = p_zona_id)
      and (p_tipo_id is null or a.tipo_averia_id = p_tipo_id)
  ) x
  where x.etapa is not null
  order by x.fecha_registro, x.averia_codigo;
end;
$$;


-- ---------------------------------------------------------------------
-- Permisos para llamar a la función (solo usuarios con sesión; el rol gerente se valida dentro)
-- ---------------------------------------------------------------------
revoke execute on function public.embudo_atencion(date, date, int, int) from public, anon;
grant  execute on function public.embudo_atencion(date, date, int, int) to authenticated;