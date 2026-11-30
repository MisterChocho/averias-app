-- =====================================================================
-- HU22 · Visualizar efectividad de la digitalización
-- JOJO-194 Crear Base de Datos
-- Ejecutar UNA vez en Supabase > SQL Editor, después de 01 a 17.
-- Es seguro volver a ejecutarlo (usa "create or replace").
-- =====================================================================

create or replace function public.efectividad_digital(
  p_desde   date,
  p_hasta   date,
  p_periodo text
)
returns table (
  periodo     date,
  sin_tecnico int,
  en_campo    int
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_unidad text;
begin
  if public.rol_actual() is distinct from 'gerente' then
    raise exception 'Solo el gerente puede ver la digitalización.';
  end if;

  v_unidad := case p_periodo
                when 'dia'    then 'day'
                when 'semana' then 'week'
                when 'mes'    then 'month'
              end;
  if v_unidad is null then
    raise exception 'Elige día, semana o mes.';
  end if;

  if p_desde is not null and p_hasta is not null and p_desde > p_hasta then
    raise exception 'La fecha inicial no puede ser posterior a la final.';
  end if;

  return query
  select
    x.periodo,
    (count(*) filter (where x.sin_tecnico))::int,
    (count(*) filter (where x.en_campo))::int
  from (
    select
      date_trunc(v_unidad, a.fecha_registro at time zone 'America/Lima')::date as periodo,
      (a.estado = 'Resuelta'
         and not exists (select 1 from public.ordenes o where o.averia_id = a.id)) as sin_tecnico,
      exists (select 1 from public.ordenes o where o.averia_id = a.id)           as en_campo
    from public.averias a
    where (p_desde is null or (a.fecha_registro at time zone 'America/Lima')::date >= p_desde)
      and (p_hasta is null or (a.fecha_registro at time zone 'America/Lima')::date <= p_hasta)
  ) x
  where x.sin_tecnico or x.en_campo
  group by x.periodo
  order by x.periodo;
end;
$$;

revoke execute on function public.efectividad_digital(date, date, text) from public, anon;
grant  execute on function public.efectividad_digital(date, date, text) to authenticated;