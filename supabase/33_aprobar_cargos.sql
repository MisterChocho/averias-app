-- Aplicar después de restringir la lectura de los cargos a gerencia.
begin;

alter table public.cargos_fuera_garantia
  add column aprobado_en timestamptz,
  add column aprobado_por uuid references public.perfiles(id),
  add constraint cargos_aprobacion_completa
    check ((aprobado_en is null) = (aprobado_por is null));

create function orsted_privado.aprobar_cargo(p_cargo_id uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or public.rol_actual() is distinct from 'gerente'::public.rol_usuario then
    raise exception 'Solo gerencia puede aprobar cargos.' using errcode = '42501';
  end if;

  update public.cargos_fuera_garantia
  set aprobado_en = now(), aprobado_por = v_uid
  where id = p_cargo_id and aprobado_en is null and aplicado_en is null;
  if found then
    return true;
  end if;

  if not exists (select 1 from public.cargos_fuera_garantia where id = p_cargo_id) then
    raise exception 'El cargo no existe.' using errcode = 'P0001';
  end if;
  return false;
end;
$$;

create function public.aprobar_cargo(p_cargo_id uuid)
returns boolean
language sql security invoker set search_path = ''
as $$ select orsted_privado.aprobar_cargo(p_cargo_id) $$;

revoke execute on function orsted_privado.aprobar_cargo(uuid) from public, anon;
revoke execute on function public.aprobar_cargo(uuid) from public, anon;
grant execute on function orsted_privado.aprobar_cargo(uuid) to authenticated;
grant execute on function public.aprobar_cargo(uuid) to authenticated;

create or replace function orsted_privado.notas_cargo_cliente(p_cargo_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(nota) order by nota.creado_en desc, nota.id desc), '[]'::jsonb)
  from (
    select c.id, c.codigo_orden, c.motivo, c.importe, c.creado_en,
      (c.aprobado_en is not null or c.aplicado_en is not null) as aprobado,
      cliente.nombre_completo as titular,
      cliente.codigo as codigo_cliente,
      case when char_length(c.documento) = 8 then 'DNI' else 'RUC' end as tipo_documento,
      repeat('•', char_length(c.documento) - 4) || right(c.documento, 4) as documento_enmascarado
    from public.cargos_fuera_garantia c
    join public.clientes cliente on cliente.id = c.cliente_id
    where cliente.perfil_id = (select auth.uid())
      and (select public.rol_actual()) = 'cliente'
      and (p_cargo_id is null or c.id = p_cargo_id)
    order by c.creado_en desc, c.id desc
    limit 100
  ) nota;
$$;

commit;
