-- El gerente responde el reclamo del cliente (mantiene el cargo con una explicación) y puede revertir
-- una aprobación hecha por error. El cliente ve la respuesta y también los cargos anulados con su motivo.
-- Ejecutar en el SQL Editor de Supabase, después del script 38 (se puede volver a ejecutar sin problema).
begin;

alter table public.cargos_fuera_garantia
  add column if not exists respuesta_reclamo text
    check (respuesta_reclamo is null or char_length(btrim(respuesta_reclamo)) between 10 and 300),
  add column if not exists respondido_en timestamptz;

-- 1. Mantener el cargo respondiendo al reclamo (también lo aprueba si aún no lo estaba).
create or replace function orsted_privado.mantener_cargo(p_cargo_id uuid, p_respuesta text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_cargo public.cargos_fuera_garantia%rowtype;
  v_respuesta text := btrim(coalesce(p_respuesta, ''));
begin
  if auth.uid() is null or public.rol_actual() is distinct from 'gerente'::public.rol_usuario then
    raise exception 'Solo gerencia puede responder reclamos.' using errcode = '42501';
  end if;
  if char_length(v_respuesta) not between 10 and 300 then
    raise exception 'Escribe la respuesta al cliente en 10 a 300 caracteres.' using errcode = 'P0001';
  end if;

  select * into v_cargo from public.cargos_fuera_garantia where id = p_cargo_id for update;
  if not found then
    raise exception 'El cargo no existe.' using errcode = 'P0001';
  end if;
  if v_cargo.anulado_en is not null then
    raise exception 'Este cargo ya fue anulado.' using errcode = 'P0001';
  end if;
  if v_cargo.aplicado_en is not null then
    raise exception 'El cargo ya se facturó.' using errcode = 'P0001';
  end if;
  if v_cargo.reclamado_en is null then
    raise exception 'Este cargo no tiene un reclamo del cliente.' using errcode = 'P0001';
  end if;

  update public.cargos_fuera_garantia
  set respuesta_reclamo = v_respuesta, respondido_en = now(),
      aprobado_en = coalesce(aprobado_en, now()), aprobado_por = coalesce(aprobado_por, auth.uid())
  where id = p_cargo_id;
  return true;
end;
$$;

create or replace function public.mantener_cargo(p_cargo_id uuid, p_respuesta text)
returns boolean
language sql security invoker set search_path = ''
as $$ select orsted_privado.mantener_cargo(p_cargo_id, p_respuesta) $$;

-- 2. Revertir una aprobación mientras no se haya facturado.
create or replace function orsted_privado.revertir_aprobacion(p_cargo_id uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_cargo public.cargos_fuera_garantia%rowtype;
begin
  if auth.uid() is null or public.rol_actual() is distinct from 'gerente'::public.rol_usuario then
    raise exception 'Solo gerencia puede revertir aprobaciones.' using errcode = '42501';
  end if;

  select * into v_cargo from public.cargos_fuera_garantia where id = p_cargo_id for update;
  if not found then
    raise exception 'El cargo no existe.' using errcode = 'P0001';
  end if;
  if v_cargo.anulado_en is not null then
    raise exception 'Este cargo ya fue anulado.' using errcode = 'P0001';
  end if;
  if v_cargo.aplicado_en is not null then
    raise exception 'El cargo ya se facturó y no se puede revertir.' using errcode = 'P0001';
  end if;
  if v_cargo.aprobado_en is null then
    raise exception 'El cargo todavía no está aprobado.' using errcode = 'P0001';
  end if;

  update public.cargos_fuera_garantia
  set aprobado_en = null, aprobado_por = null, respuesta_reclamo = null, respondido_en = null
  where id = p_cargo_id;
  return true;
end;
$$;

create or replace function public.revertir_aprobacion(p_cargo_id uuid)
returns boolean
language sql security invoker set search_path = ''
as $$ select orsted_privado.revertir_aprobacion(p_cargo_id) $$;

-- 3. El cliente ve la respuesta a su reclamo y los cargos anulados (con el motivo).
create or replace function orsted_privado.notas_cargo_cliente(p_cargo_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(nota) order by nota.creado_en desc, nota.id desc), '[]'::jsonb)
  from (
    select c.id, c.codigo_orden, c.motivo, c.importe, c.creado_en,
      (c.aprobado_en is not null or c.aplicado_en is not null) as aprobado,
      (c.aplicado_en is not null) as facturado,
      (c.reclamado_en is not null) as reclamado,
      (c.anulado_en is not null) as anulado,
      c.motivo_anulacion,
      c.reclamo_cliente,
      c.respuesta_reclamo,
      cliente.nombre_completo as titular,
      cliente.codigo as codigo_cliente,
      case when char_length(c.documento) = 8 then 'DNI' else 'RUC' end as tipo_documento,
      case when char_length(c.documento) = 11 then c.documento
           else repeat('•', char_length(c.documento) - 4) || right(c.documento, 4) end as documento_enmascarado
    from public.cargos_fuera_garantia c
    join public.clientes cliente on cliente.id = c.cliente_id
    where cliente.perfil_id = (select auth.uid())
      and (select public.rol_actual()) = 'cliente'
      and (p_cargo_id is null or c.id = p_cargo_id)
    order by c.creado_en desc, c.id desc
    limit 100
  ) nota;
$$;

revoke execute on function orsted_privado.mantener_cargo(uuid, text) from public, anon;
revoke execute on function public.mantener_cargo(uuid, text) from public, anon;
revoke execute on function orsted_privado.revertir_aprobacion(uuid) from public, anon;
revoke execute on function public.revertir_aprobacion(uuid) from public, anon;
grant execute on function orsted_privado.mantener_cargo(uuid, text) to authenticated;
grant execute on function public.mantener_cargo(uuid, text) to authenticated;
grant execute on function orsted_privado.revertir_aprobacion(uuid) to authenticated;
grant execute on function public.revertir_aprobacion(uuid) to authenticated;

commit;
