-- Cargos fuera de garantía: el técnico reporta un cargo marcado por error y el gerente lo anula.
-- Ejecutar una vez en el SQL Editor de Supabase, después del script 34.
--   · El técnico ve los cargos que él registró (su historial) y puede reportar un error
--     mientras el cargo siga «En revisión» (sin aprobar ni facturar).
--   · El gerente ve el reporte junto al cargo y puede anularlo, con motivo, antes de aprobarlo.
--   · Un cargo anulado no se puede aprobar ni facturar, y el cliente deja de verlo.
begin;

alter table public.cargos_fuera_garantia
  add column if not exists reporte_tecnico text
    check (reporte_tecnico is null or char_length(btrim(reporte_tecnico)) between 10 and 300),
  add column if not exists reportado_en timestamptz,
  add column if not exists anulado_en timestamptz,
  add column if not exists anulado_por uuid references public.perfiles(id),
  add column if not exists motivo_anulacion text
    check (motivo_anulacion is null or char_length(btrim(motivo_anulacion)) between 10 and 300);

-- El técnico lee solo los cargos que él registró.
drop policy if exists cargos_fuera_garantia_tecnico_leer on public.cargos_fuera_garantia;
create policy cargos_fuera_garantia_tecnico_leer on public.cargos_fuera_garantia for select to authenticated
  using ((select public.rol_actual()) = 'tecnico' and creado_por = (select auth.uid()));

-- 1. El técnico reporta un error en su cargo.
create or replace function orsted_privado.reportar_cargo(p_cargo_id uuid, p_motivo text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_cargo public.cargos_fuera_garantia%rowtype;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if auth.uid() is null or public.rol_actual() is distinct from 'tecnico'::public.rol_usuario then
    raise exception 'Solo el técnico puede reportar sus cargos.' using errcode = '42501';
  end if;
  if char_length(v_motivo) not between 10 and 300 then
    raise exception 'Explica el error en 10 a 300 caracteres.' using errcode = 'P0001';
  end if;

  select * into v_cargo from public.cargos_fuera_garantia where id = p_cargo_id for update;
  if not found or v_cargo.creado_por is distinct from auth.uid() then
    raise exception 'Solo puedes reportar los cargos que registraste.' using errcode = 'P0001';
  end if;
  if v_cargo.anulado_en is not null then
    raise exception 'Este cargo ya fue anulado.' using errcode = 'P0001';
  end if;
  if v_cargo.aprobado_en is not null or v_cargo.aplicado_en is not null then
    raise exception 'El cargo ya fue aprobado; comunícate con el gerente.' using errcode = 'P0001';
  end if;

  update public.cargos_fuera_garantia
  set reporte_tecnico = v_motivo, reportado_en = now()
  where id = p_cargo_id;
  return true;
end;
$$;

create or replace function public.reportar_cargo(p_cargo_id uuid, p_motivo text)
returns boolean
language sql security invoker set search_path = ''
as $$ select orsted_privado.reportar_cargo(p_cargo_id, p_motivo) $$;

-- 2. El gerente anula un cargo que todavía no aprobó.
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
  if v_cargo.aprobado_en is not null or v_cargo.aplicado_en is not null then
    raise exception 'Solo se pueden anular cargos que aún no fueron aprobados.' using errcode = 'P0001';
  end if;

  update public.cargos_fuera_garantia
  set anulado_en = now(), anulado_por = auth.uid(), motivo_anulacion = v_motivo
  where id = p_cargo_id;
  return true;
end;
$$;

create or replace function public.anular_cargo(p_cargo_id uuid, p_motivo text)
returns boolean
language sql security invoker set search_path = ''
as $$ select orsted_privado.anular_cargo(p_cargo_id, p_motivo) $$;

-- 3. Aprobar: un cargo anulado ya no se puede aprobar.
create or replace function orsted_privado.aprobar_cargo(p_cargo_id uuid)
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
  where id = p_cargo_id and aprobado_en is null and aplicado_en is null and anulado_en is null;
  if found then
    return true;
  end if;

  if not exists (select 1 from public.cargos_fuera_garantia where id = p_cargo_id) then
    raise exception 'El cargo no existe.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.cargos_fuera_garantia where id = p_cargo_id and anulado_en is not null) then
    raise exception 'Este cargo fue anulado y no se puede aprobar.' using errcode = 'P0001';
  end if;
  return false;
end;
$$;

-- 4. Facturación: solo cargos aprobados y no anulados.
create or replace function public.confirmar_cargos_facturados(p_confirmaciones jsonb)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_dato jsonb;
  v_cargo public.cargos_fuera_garantia%rowtype;
  v_recibo text;
  v_periodo date;
  v_total integer := 0;
begin
  if public.rol_actual() is distinct from 'gerente'::public.rol_usuario then
    raise exception 'Solo gerencia puede registrar la confirmación de facturación.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_confirmaciones) is distinct from 'array'
    or jsonb_array_length(p_confirmaciones) not between 1 and 500 then
    raise exception 'Ingresa entre una y 500 confirmaciones.' using errcode = 'P0001';
  end if;

  for v_dato in select value from jsonb_array_elements(p_confirmaciones) order by value->>'cargo_id'
  loop
    v_recibo := btrim(v_dato->>'numero_recibo');
    if coalesce(v_dato->>'cargo_id', '') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      or coalesce(v_recibo, '') !~ '^[a-zA-Z0-9][a-zA-Z0-9 ./_-]{0,59}$'
      or coalesce(v_dato->>'periodo_recibo', '') !~ '^20[0-9]{2}-(0[1-9]|1[0-2])$' then
      raise exception 'Cada confirmación requiere un ID, un número de recibo y un periodo AAAA-MM.' using errcode = 'P0001';
    end if;
    v_periodo := ((v_dato->>'periodo_recibo') || '-01')::date;

    select * into v_cargo from public.cargos_fuera_garantia
    where id = (v_dato->>'cargo_id')::uuid for update;
    if not found then
      raise exception 'No se encontró uno de los cargos indicados.' using errcode = 'P0001';
    end if;
    if v_cargo.anulado_en is not null then
      raise exception 'El cargo de la orden % fue anulado y no se puede facturar.', v_cargo.codigo_orden using errcode = 'P0001';
    end if;
    if v_cargo.aprobado_en is null and v_cargo.aplicado_en is null then
      raise exception 'El cargo de la orden % aún no está aprobado.', v_cargo.codigo_orden using errcode = 'P0001';
    end if;
    if v_cargo.aplicado_en is not null then
      if v_cargo.numero_recibo is distinct from v_recibo or v_cargo.periodo_recibo is distinct from v_periodo then
        raise exception 'La orden % ya tiene otro recibo confirmado.', v_cargo.codigo_orden using errcode = 'P0001';
      end if;
      continue;
    end if;
    if v_periodo < v_cargo.periodo_previsto then
      raise exception 'El periodo de la orden % es anterior al previsto.', v_cargo.codigo_orden using errcode = 'P0001';
    end if;
    update public.cargos_fuera_garantia set numero_recibo = v_recibo, periodo_recibo = v_periodo,
      aplicado_en = now(), aplicado_por = auth.uid() where id = v_cargo.id;
    v_total := v_total + 1;
  end loop;
  return v_total;
end;
$$;

-- 5. Notas del cliente: un cargo anulado deja de mostrarse.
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
      and c.anulado_en is null
      and (p_cargo_id is null or c.id = p_cargo_id)
    order by c.creado_en desc, c.id desc
    limit 100
  ) nota;
$$;

revoke execute on function orsted_privado.reportar_cargo(uuid, text) from public, anon;
revoke execute on function public.reportar_cargo(uuid, text) from public, anon;
revoke execute on function orsted_privado.anular_cargo(uuid, text) from public, anon;
revoke execute on function public.anular_cargo(uuid, text) from public, anon;
grant execute on function orsted_privado.reportar_cargo(uuid, text) to authenticated;
grant execute on function public.reportar_cargo(uuid, text) to authenticated;
grant execute on function orsted_privado.anular_cargo(uuid, text) to authenticated;
grant execute on function public.anular_cargo(uuid, text) to authenticated;

commit;
