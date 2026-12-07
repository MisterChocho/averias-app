-- Validaciones de horario y duplicados, aviso al devolver una orden y lista de cobros por problema.
-- Ejecutar en el SQL Editor de Supabase, después del script 36 (se puede volver a ejecutar sin problema).
begin;

-- ---------- 1. Lista de cobros por problema ----------
create table if not exists public.cobros_fuera_garantia (
  id serial primary key,
  concepto text not null unique check (char_length(btrim(concepto)) between 3 and 80),
  importe numeric(10,2) not null check (importe > 0),
  tipo_averia_id int references public.tipos_averia(id),
  activo boolean not null default true
);

alter table public.cobros_fuera_garantia enable row level security;
revoke all on public.cobros_fuera_garantia from public, anon, authenticated;
grant select, insert, update on public.cobros_fuera_garantia to authenticated;
grant usage on sequence public.cobros_fuera_garantia_id_seq to authenticated;

drop policy if exists cobros_leer on public.cobros_fuera_garantia;
create policy cobros_leer on public.cobros_fuera_garantia for select to authenticated
  using (public.rol_actual() in ('gerente', 'tecnico'));
drop policy if exists cobros_insertar on public.cobros_fuera_garantia;
create policy cobros_insertar on public.cobros_fuera_garantia for insert to authenticated
  with check (public.rol_actual() = 'gerente');
drop policy if exists cobros_editar on public.cobros_fuera_garantia;
create policy cobros_editar on public.cobros_fuera_garantia for update to authenticated
  using (public.rol_actual() = 'gerente') with check (public.rol_actual() = 'gerente');

insert into public.cobros_fuera_garantia (concepto, importe, tipo_averia_id)
select c.concepto, c.importe, t.id
from (values
  ('Cambio de router',                         120.00, 'Router averiado'),
  ('Cambio de cable (tramo dañado)',            45.00, 'Cable dañado'),
  ('Reparación de instalación del cliente',     80.00, 'Instalación defectuosa'),
  ('Cambio de conector o splitter',             25.00, null),
  ('Cambio de decodificador',                  150.00, null),
  ('Cambio de fuente o adaptador',              35.00, null),
  ('Reconexión de acometida',                   60.00, null)
) as c(concepto, importe, tipo)
left join public.tipos_averia t on t.nombre = c.tipo
on conflict (concepto) do nothing;

-- El cobro debe ser el de la lista de cobros o la tarifa general vigente.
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
  v_importe_lista numeric(10,2);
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
    select importe into v_importe_lista from public.cobros_fuera_garantia
    where activo and importe = p_importe_esperado limit 1;
    if v_importe_lista is not null then
      v_importe := v_importe_lista;
    elsif v_importe is null then
      raise exception 'Aún no hay una tarifa activa para atención fuera de garantía.' using errcode = 'P0001';
    elsif p_importe_esperado is distinct from v_importe then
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

revoke execute on function public.cerrar_orden_con_cobertura(uuid, text[], text, numeric) from public, anon;
grant execute on function public.cerrar_orden_con_cobertura(uuid, text[], text, numeric) to authenticated;

-- ---------- 2. Un técnico no toma dos órdenes en la misma fecha y franja ----------
create or replace function public.autoasignar_orden(p_orden_id uuid)
returns json
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tec     public.tecnicos;
  v_orden   public.ordenes;
  v_activas int;
  v_choque  text;
begin
  if public.rol_actual() is distinct from 'tecnico' then
    raise exception 'Solo un técnico puede autoasignarse órdenes.';
  end if;

  select * into v_tec from public.tecnicos where perfil_id = auth.uid();
  if not found then
    raise exception 'Tu usuario no está registrado como técnico. Pide al gerente que te dé de alta.';
  end if;
  if v_tec.estado <> 'Activo' then
    raise exception 'Tu cuenta de técnico está inactiva. Pide al gerente que la active.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_tec.id::text, 0));

  select * into v_orden from public.ordenes where id = p_orden_id;
  if not found then
    raise exception 'La orden no existe.';
  end if;

  if v_orden.estado <> 'Pendiente' or v_orden.tecnico_id is not null then
    raise exception 'Esta orden ya no está disponible.';
  end if;

  if not public.orden_en_mi_zona(p_orden_id) then
    raise exception 'Esta orden no pertenece a tu zona.';
  end if;

  v_activas := public.ordenes_activas_tecnico(v_tec.id);
  if v_activas >= v_tec.max_ordenes then
    raise exception 'Ya tienes el máximo de órdenes activas (% de %). Termina una para tomar otra.',
      v_activas, v_tec.max_ordenes;
  end if;

  if v_orden.fecha_visita is not null then
    select o.codigo into v_choque
    from public.ordenes o
    where o.tecnico_id = v_tec.id
      and o.estado in ('Asignada', 'En atención')
      and o.fecha_visita = v_orden.fecha_visita
      and o.franja = v_orden.franja
    limit 1;
    if v_choque is not null then
      raise exception 'Ya tienes la orden % el mismo día en la franja de la %. Elige otra visita.',
        v_choque, lower(v_orden.franja);
    end if;
  end if;

  update public.ordenes
  set tecnico_id       = v_tec.id,
      estado           = 'Asignada',
      fecha_asignacion = now()
  where id = p_orden_id
    and estado = 'Pendiente'
    and tecnico_id is null
  returning * into v_orden;

  if not found then
    raise exception 'Esta orden ya no está disponible.';
  end if;

  return json_build_object(
    'orden_id',         v_orden.id,
    'codigo',           v_orden.codigo,
    'estado',           v_orden.estado,
    'fecha_asignacion', v_orden.fecha_asignacion,
    'ordenes_activas',  v_activas + 1,
    'max_ordenes',      v_tec.max_ordenes
  );
end;
$$;

revoke execute on function public.autoasignar_orden(uuid) from public, anon;
grant execute on function public.autoasignar_orden(uuid) to authenticated;

-- ---------- 3. El cliente no duplica averías abiertas del mismo tipo ----------
create or replace function public.bloquear_averia_duplicada_web()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_codigo text;
begin
  if new.canal is distinct from 'web' then
    return new;
  end if;

  select a.codigo into v_codigo
  from public.averias a
  where a.cliente_id = new.cliente_id
    and a.tipo_averia_id = new.tipo_averia_id
    and (
      a.estado in ('Reportada', 'En diagnóstico')
      or (a.estado = 'No resuelta' and (
            exists (select 1 from public.ordenes o
                    where o.averia_id = a.id and o.estado in ('Pendiente', 'Asignada', 'En atención'))
            or not exists (select 1 from public.ordenes o where o.averia_id = a.id)))
    )
  limit 1;

  if v_codigo is not null then
    raise exception 'Ya reportaste esta avería (%). Espera su atención antes de reportarla otra vez.', v_codigo
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists averia_web_sin_duplicados on public.averias;
create trigger averia_web_sin_duplicados
  before insert on public.averias
  for each row execute function public.bloquear_averia_duplicada_web();

-- ---------- 4. Al devolver una orden, se avisa a los otros técnicos de la zona ----------
create or replace function orsted_privado.devolver_orden(p_orden_id uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_tecnico uuid := public.mi_tecnico_id();
  v_orden record;
  v_zona int;
  v_nombre text;
begin
  if v_tecnico is null then
    raise exception 'Tu cuenta de técnico no está activa.' using errcode = 'P0001';
  end if;

  select id, codigo, estado, tecnico_id into v_orden from public.ordenes where id = p_orden_id for update;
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

  select c.zona_id, z.nombre into v_zona, v_nombre
  from public.ordenes o
  join public.averias a on a.id = o.averia_id
  join public.clientes c on c.id = a.cliente_id
  left join public.zonas z on z.id = c.zona_id
  where o.id = p_orden_id;

  insert into public.notificaciones (tecnico_id, orden_id, mensaje)
  select t.id, p_orden_id,
    'La orden ' || v_orden.codigo || ' volvió a estar disponible en ' || coalesce(v_nombre, 'tu zona')
      || '. Tómala desde «Órdenes disponibles».'
  from public.tecnicos t
  join public.tecnico_zonas tz on tz.tecnico_id = t.id and tz.zona_id = v_zona
  where t.estado = 'Activo'
    and t.id <> v_tecnico
    and public.ordenes_activas_tecnico(t.id) < t.max_ordenes;

  return true;
end;
$$;

-- ---------- 5. Nota de cargo: a las empresas se les muestra el RUC completo; a las personas, el DNI enmascarado ----------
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
      case when char_length(c.documento) = 11 then c.documento
           else repeat('•', char_length(c.documento) - 4) || right(c.documento, 4) end as documento_enmascarado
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

commit;
