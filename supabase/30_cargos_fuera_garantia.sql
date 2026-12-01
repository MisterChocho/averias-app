-- Ejecutar después de los scripts de cierre, avisos e historial.
begin;

create table if not exists public.tarifa_fuera_garantia (
  id boolean primary key default true check (id),
  importe numeric(10,2) check (importe > 0)
);

insert into public.tarifa_fuera_garantia (id) values (true) on conflict do nothing;

create table if not exists public.cargos_fuera_garantia (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null unique references public.ordenes(id),
  cliente_id uuid not null references public.clientes(id),
  documento text not null check (documento ~ '^(\d{8}|\d{11})$'),
  codigo_orden text not null,
  motivo text not null check (char_length(btrim(motivo)) between 10 and 500),
  importe numeric(10,2) not null check (importe > 0),
  creado_por uuid not null references public.perfiles(id),
  creado_en timestamptz not null default now(),
  periodo_previsto date not null,
  numero_recibo text,
  periodo_recibo date,
  aplicado_en timestamptz,
  aplicado_por uuid references public.perfiles(id),
  check ((numero_recibo is null and periodo_recibo is null and aplicado_en is null and aplicado_por is null)
      or (numero_recibo is not null and periodo_recibo is not null and aplicado_en is not null and aplicado_por is not null))
);

create index if not exists cargos_fuera_garantia_cliente_fecha
  on public.cargos_fuera_garantia (cliente_id, creado_en desc);
create index if not exists cargos_fuera_garantia_pendientes
  on public.cargos_fuera_garantia (periodo_previsto, id) where aplicado_en is null;

alter table public.tarifa_fuera_garantia enable row level security;
alter table public.cargos_fuera_garantia enable row level security;
revoke all on public.tarifa_fuera_garantia, public.cargos_fuera_garantia from public, anon, authenticated;
grant select on public.tarifa_fuera_garantia, public.cargos_fuera_garantia to authenticated;
grant update (importe) on public.tarifa_fuera_garantia to authenticated;

drop policy if exists tarifa_fuera_garantia_leer on public.tarifa_fuera_garantia;
create policy tarifa_fuera_garantia_leer on public.tarifa_fuera_garantia for select to authenticated
  using (public.rol_actual() in ('gerente', 'tecnico'));
drop policy if exists tarifa_fuera_garantia_editar on public.tarifa_fuera_garantia;
create policy tarifa_fuera_garantia_editar on public.tarifa_fuera_garantia for update to authenticated
  using (public.rol_actual() = 'gerente') with check (public.rol_actual() = 'gerente');

drop policy if exists cargos_fuera_garantia_leer on public.cargos_fuera_garantia;
create policy cargos_fuera_garantia_leer on public.cargos_fuera_garantia for select to authenticated
  using (public.rol_actual() = 'gerente'
      or (public.rol_actual() = 'cliente' and cliente_id = public.mi_cliente_id()));

create or replace function public.cerrar_orden_con_cobertura(
  p_orden_id uuid, p_rutas text[], p_motivo text, p_importe_esperado numeric
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_tecnico uuid := public.mi_tecnico_id();
  v_orden record;
  v_cliente record;
  v_importe numeric(10,2);
  v_motivo text := nullif(btrim(p_motivo), '');
  v_resultado jsonb;
begin
  if public.rol_actual() is distinct from 'tecnico'::public.rol_usuario or v_tecnico is null then
    raise exception 'Tu cuenta de técnico no está activa.' using errcode = 'P0001';
  end if;

  select id, codigo, estado, tecnico_id, averia_id into v_orden
  from public.ordenes where id = p_orden_id for update;
  if not found then
    raise exception 'La orden no existe.' using errcode = 'P0001';
  end if;
  if v_orden.tecnico_id is distinct from v_tecnico then
    raise exception 'Solo puedes cerrar órdenes asignadas a ti.' using errcode = 'P0001';
  end if;
  if v_orden.estado = 'Cerrada' then
    raise exception 'Esta orden ya está cerrada.' using errcode = 'P0001';
  end if;

  if coalesce(cardinality(p_rutas), 0) not between 1 and 5 then
    raise exception 'Adjunta entre una y cinco fotografías como evidencia.' using errcode = 'P0001';
  end if;
  if (select count(distinct ruta) from unnest(p_rutas) as t(ruta)) <> cardinality(p_rutas)
    or exists (
      select 1 from unnest(p_rutas) as t(ruta)
      where t.ruta !~* ('^' || p_orden_id::text || '/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$')
         or not exists (
           select 1 from storage.objects s where s.bucket_id = 'evidencias' and s.name = t.ruta
             and coalesce(to_jsonb(s)->>'owner_id', to_jsonb(s)->>'owner') = v_uid::text
         )
    ) then
    raise exception 'Verifica que las fotografías se hayan subido para esta orden.' using errcode = 'P0001';
  end if;

  if p_motivo is not null or p_importe_esperado is not null then
    if v_motivo is null or char_length(v_motivo) not between 10 and 500 then
      raise exception 'Describe el daño atribuible al cliente (de 10 a 500 caracteres).' using errcode = 'P0001';
    end if;
    select importe into v_importe from public.tarifa_fuera_garantia where id for share;
    if v_importe is null then
      raise exception 'Aún no hay una tarifa activa para atención fuera de garantía.' using errcode = 'P0001';
    end if;
    if p_importe_esperado is distinct from v_importe then
      raise exception 'La tarifa cambió. Actualiza la página antes de confirmar el cargo.' using errcode = 'P0001';
    end if;

    select c.id, btrim(c.documento) as documento into v_cliente
    from public.averias a join public.clientes c on c.id = a.cliente_id
    where a.id = v_orden.averia_id;
    if not found or v_cliente.documento !~ '^([0-9]{8}|[0-9]{11})$' then
      raise exception 'La ficha del cliente debe tener un DNI o RUC válido para programar el cargo.' using errcode = 'P0001';
    end if;
  end if;

  v_resultado := public.cerrar_orden(p_orden_id, p_rutas);

  if v_motivo is not null then
    insert into public.cargos_fuera_garantia
      (orden_id, cliente_id, documento, codigo_orden, motivo, importe, creado_por, periodo_previsto)
    values (p_orden_id, v_cliente.id, v_cliente.documento, v_orden.codigo, v_motivo, v_importe, v_uid,
      (date_trunc('month', now() at time zone 'America/Lima') + interval '1 month')::date);
  end if;

  return v_resultado;
end;
$$;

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

revoke execute on function public.cerrar_orden_con_cobertura(uuid, text[], text, numeric) from public, anon;
revoke execute on function public.confirmar_cargos_facturados(jsonb) from public, anon;
grant execute on function public.cerrar_orden_con_cobertura(uuid, text[], text, numeric) to authenticated;
grant execute on function public.confirmar_cargos_facturados(jsonb) to authenticated;

commit;
