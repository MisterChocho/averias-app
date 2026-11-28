-- =====================================================================
-- HU21 · Consultar tiempos promedio de atención por etapa
-- JOJO-187 Crear Base de Datos (2 de 2: función de tiempos)
-- Ejecutar UNA vez en Supabase > SQL Editor, después de 01 a 16 (necesita la tabla parametros).
-- Es seguro volver a ejecutarlo (usa "create or replace").
-- =====================================================================


create or replace function public.tiempos_atencion(
  p_tecnico_id uuid,
  p_zona_id    int,
  p_tipo_id    int
)
returns table (
  ordenes           int,
  horas_total       numeric,
  horas_antes_orden numeric,
  horas_pendiente   numeric,
  horas_asignada    numeric,
  horas_atencion    numeric,
  meta              numeric
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
begin
  if public.rol_actual() is distinct from 'gerente' then
    raise exception 'Solo el gerente puede ver los tiempos.';
  end if;

  return query
  select
    count(*)::int,
    round(avg(b.h_total)::numeric, 1),
    round(avg(b.h_antes)::numeric, 1),
    round(avg(b.h_pend)::numeric, 1),
    round(avg(b.h_asig)::numeric, 1),
    round(avg(b.h_aten)::numeric, 1),
    (select p.valor from public.parametros p where p.clave = 'meta_horas_solucion')
  from (
    select
      extract(epoch from (o.fecha_cierre     - a.fecha_registro))   / 3600.0 as h_total,
      extract(epoch from (o.fecha_registro   - a.fecha_registro))   / 3600.0 as h_antes,
      extract(epoch from (o.fecha_asignacion - o.fecha_registro))   / 3600.0 as h_pend,
      extract(epoch from (pa.primera         - o.fecha_asignacion)) / 3600.0 as h_asig,
      extract(epoch from (o.fecha_cierre     - pa.primera))         / 3600.0 as h_aten
    from public.averias a
    join public.clientes c on c.id = a.cliente_id
    join lateral (
      select o2.id, o2.estado, o2.tecnico_id, o2.fecha_registro, o2.fecha_asignacion, o2.fecha_cierre
      from public.ordenes o2
      where o2.averia_id = a.id
      order by o2.fecha_registro desc, o2.codigo desc
      limit 1
    ) o on true
    left join lateral (
      select min(x.fecha) as primera
      from public.atenciones x
      where x.orden_id = o.id
    ) pa on true
    where o.estado = 'Cerrada'
      and (p_tecnico_id is null or o.tecnico_id = p_tecnico_id)
      and (p_zona_id    is null or c.zona_id = p_zona_id)
      and (p_tipo_id    is null or a.tipo_averia_id = p_tipo_id)
  ) b;
end;
$$;

revoke execute on function public.tiempos_atencion(uuid, int, int) from public, anon;
grant  execute on function public.tiempos_atencion(uuid, int, int) to authenticated;