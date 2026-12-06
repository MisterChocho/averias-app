-- Gerente: devuelve a «Pendiente» las órdenes activas de un técnico inactivo,
-- para que otro técnico de la zona pueda tomarlas desde «Órdenes disponibles».
-- Ejecutar una vez en el SQL Editor de Supabase, después del script 33.
begin;

create schema if not exists orsted_privado;

create or replace function orsted_privado.liberar_ordenes_tecnico(p_tecnico_id uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_estado public.estado_tecnico;
  v_cantidad integer;
begin
  if auth.uid() is null or public.rol_actual() is distinct from 'gerente'::public.rol_usuario then
    raise exception 'Solo el gerente puede liberar órdenes.' using errcode = '42501';
  end if;

  select estado into v_estado from public.tecnicos where id = p_tecnico_id;
  if not found then
    raise exception 'El técnico no existe.' using errcode = 'P0001';
  end if;
  if v_estado <> 'Inactivo' then
    raise exception 'Solo se pueden liberar las órdenes de un técnico inactivo.' using errcode = 'P0001';
  end if;

  update public.ordenes
  set estado = 'Pendiente', tecnico_id = null, fecha_asignacion = null
  where tecnico_id = p_tecnico_id and estado in ('Asignada', 'En atención');
  get diagnostics v_cantidad = row_count;

  return v_cantidad;
end;
$$;

create or replace function public.liberar_ordenes_tecnico(p_tecnico_id uuid)
returns integer
language sql security invoker set search_path = ''
as $$ select orsted_privado.liberar_ordenes_tecnico(p_tecnico_id) $$;

revoke execute on function orsted_privado.liberar_ordenes_tecnico(uuid) from public, anon;
revoke execute on function public.liberar_ordenes_tecnico(uuid) from public, anon;
grant execute on function orsted_privado.liberar_ordenes_tecnico(uuid) to authenticated;
grant execute on function public.liberar_ordenes_tecnico(uuid) to authenticated;

commit;
