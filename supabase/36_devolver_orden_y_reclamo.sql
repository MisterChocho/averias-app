-- 1) El técnico devuelve una orden que tomó por error (Asignada y sin atención) → vuelve a «Pendiente».
-- 2) El cliente reclama un cargo mientras está «En revisión»; el gerente lo ve y puede anularlo.
-- Ejecutar en el SQL Editor de Supabase, después del script 35 (se puede volver a ejecutar sin problema).
begin;

-- ---------- 1. Devolver orden ----------
create or replace function orsted_privado.devolver_orden(p_orden_id uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_tecnico uuid := public.mi_tecnico_id();
  v_orden record;
begin
  if v_tecnico is null then
    raise exception 'Tu cuenta de técnico no está activa.' using errcode = 'P0001';
  end if;

  select id, estado, tecnico_id into v_orden from public.ordenes where id = p_orden_id for update;
  if not found or v_orden.tecnico_id is distinct from v_tecnico then
    raise exception 'Solo puedes devolver órdenes asignadas a ti.' using errcode = 'P0001';
  end if;
  if v_orden.estado <> 'Asignada'
     or exists (select 1 from public.atenciones a where a.orden_id = p_orden_id) then
    raise exception 'Solo puedes devolver una orden que aún no atendiste.' using errcode = 'P0001';
  end if;

  update public.ordenes
  set estado = 'Pendiente', tecnico_id = null, fecha_asignacion = null
  where id = p_orden_id;
  return true;
end;
$$;

create or replace function public.devolver_orden(p_orden_id uuid)
returns boolean
language sql security invoker set search_path = ''
as $$ select orsted_privado.devolver_orden(p_orden_id) $$;

-- ---------- 2. Reclamo del cliente ----------
alter table public.cargos_fuera_garantia
  add column if not exists reclamo_cliente text
    check (reclamo_cliente is null or char_length(btrim(reclamo_cliente)) between 10 and 300),
  add column if not exists reclamado_en timestamptz;

create or replace function orsted_privado.reclamar_cargo(p_cargo_id uuid, p_motivo text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_cargo public.cargos_fuera_garantia%rowtype;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if public.rol_actual() is distinct from 'cliente'::public.rol_usuario then
    raise exception 'Solo el cliente puede reclamar su cargo.' using errcode = '42501';
  end if;
  if char_length(v_motivo) not between 10 and 300 then
    raise exception 'Cuéntanos el motivo en 10 a 300 caracteres.' using errcode = 'P0001';
  end if;

  select * into v_cargo from public.cargos_fuera_garantia where id = p_cargo_id for update;
  if not found or v_cargo.cliente_id is distinct from public.mi_cliente_id() then
    raise exception 'El cargo no existe.' using errcode = 'P0001';
  end if;
  if v_cargo.anulado_en is not null then
    raise exception 'Este cargo ya fue anulado.' using errcode = 'P0001';
  end if;
  if v_cargo.aprobado_en is not null or v_cargo.aplicado_en is not null then
    raise exception 'Este cargo ya fue aprobado; comunícate con atención al cliente.' using errcode = 'P0001';
  end if;
  if v_cargo.reclamado_en is not null then
    raise exception 'Ya enviaste un reclamo para este cargo.' using errcode = 'P0001';
  end if;

  update public.cargos_fuera_garantia
  set reclamo_cliente = v_motivo, reclamado_en = now()
  where id = p_cargo_id;
  return true;
end;
$$;

create or replace function public.reclamar_cargo(p_cargo_id uuid, p_motivo text)
returns boolean
language sql security invoker set search_path = ''
as $$ select orsted_privado.reclamar_cargo(p_cargo_id, p_motivo) $$;

-- Anular: también un cargo aprobado que tiene reclamo, mientras no se haya facturado.
create or replace function orsted_privado.anular_cargo(p_cargo_id uuid, p_motivo text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_cargo public.cargos_fuera_garantia%rowtype;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if auth.uid() is null or public.rol_actual() is distinct from 'gerente'::public.rol_usuario then
    raise exception 'Solo gerencia puede anular cargos.' using errcode = '42501';
  end if;
  if char_length(v_motivo) not between 10 and 300 then
    raise exception 'Indica el motivo de la anulación en 10 a 300 caracteres.' using errcode = 'P0001';
  end if;

  select * into v_cargo from public.cargos_fuera_garantia where id = p_cargo_id for update;
  if not found then
    raise exception 'El cargo no existe.' using errcode = 'P0001';
  end if;
  if v_cargo.anulado_en is not null then
    raise exception 'Este cargo ya fue anulado.' using errcode = 'P0001';
  end if;
  if v_cargo.aplicado_en is not null then
    raise exception 'El cargo ya se facturó y no se puede anular.' using errcode = 'P0001';
  end if;
  if v_cargo.aprobado_en is not null and v_cargo.reclamado_en is null then
    raise exception 'Un cargo aprobado solo se anula si el cliente lo reclamó.' using errcode = 'P0001';
  end if;

  update public.cargos_fuera_garantia
  set anulado_en = now(), anulado_por = auth.uid(), motivo_anulacion = v_motivo
  where id = p_cargo_id;
  return true;
end;
$$;

-- El cliente ve si ya reclamó (para no mostrarle otra vez el botón).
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
      cliente.nombre_completo as titular,
      cliente.codigo as codigo_cliente,
      case when char_length(c.documento) = 8 then 'DNI' else 'RUC' end as tipo_documento,
      repeat('•', char_length(c.documento) - 4) || right(c.documento, 4) as documento_enmascarado
    from public.cargos_fuera_garantia c
    join public.clientes cliente on cliente.id = c.cliente_id
    where cliente.perfil_id = (select auth.uid())
      and (select public.rol_actual()) = 'cliente'
      and c.anulado_en is null
      and (p_cargo_id is null or c.id = p_cargo_id)
    order by c.creado_en desc, c.id desc
    limit 100
  ) nota;
$$;

revoke execute on function orsted_privado.devolver_orden(uuid) from public, anon;
revoke execute on function public.devolver_orden(uuid) from public, anon;
revoke execute on function orsted_privado.reclamar_cargo(uuid, text) from public, anon;
revoke execute on function public.reclamar_cargo(uuid, text) from public, anon;
grant execute on function orsted_privado.devolver_orden(uuid) to authenticated;
grant execute on function public.devolver_orden(uuid) to authenticated;
grant execute on function orsted_privado.reclamar_cargo(uuid, text) to authenticated;
grant execute on function public.reclamar_cargo(uuid, text) to authenticated;

commit;
