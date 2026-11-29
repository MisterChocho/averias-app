-- =====================================================================
-- 27 · HU27 (avisos al cliente) y HU29 (historial de cambios de la orden)
-- Frontend: Sneider Araneda (JOJO-224 y JOJO-238)
--
-- Requiere haber ejecutado antes 25_programar_visita.sql, que crea
-- public.historial_orden y registra los cambios de fecha y franja de la visita.
-- Este archivo es idempotente: se puede ejecutar más de una vez.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- HU29 · El gerente también puede leer el historial de las órdenes.
-- ---------------------------------------------------------------------
drop policy if exists ho_ver_gerente on public.historial_orden;
create policy ho_ver_gerente on public.historial_orden
  for select to authenticated
  using (public.rol_actual() = 'gerente');

-- ---------------------------------------------------------------------
-- HU29 · Registrar estado, técnico, dirección y teléfono.
-- (La fecha y la franja de la visita ya las registra 25_programar_visita.sql.)
-- ---------------------------------------------------------------------
create or replace function public.registrar_cambio_orden()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ant text;
  v_nue text;
begin
  if tg_op = 'INSERT' then
    insert into public.historial_orden (orden_id, usuario_id, campo, valor_anterior, valor_nuevo)
    values (new.id, auth.uid(), 'Estado', null, new.estado::text);
    return new;
  end if;

  if new.estado is distinct from old.estado then
    insert into public.historial_orden (orden_id, usuario_id, campo, valor_anterior, valor_nuevo, motivo)
    values (
      new.id, auth.uid(), 'Estado', old.estado::text, new.estado::text,
      case when new.estado = 'Cancelada' then new.motivo_cancelacion end
    );
  end if;

  if new.tecnico_id is distinct from old.tecnico_id then
    select nombre_completo into v_ant from public.tecnicos where id = old.tecnico_id;
    select nombre_completo into v_nue from public.tecnicos where id = new.tecnico_id;
    insert into public.historial_orden (orden_id, usuario_id, campo, valor_anterior, valor_nuevo)
    values (new.id, auth.uid(), 'Técnico', coalesce(v_ant, 'Sin asignar'), coalesce(v_nue, 'Sin asignar'));
  end if;

  if new.direccion_atencion is distinct from old.direccion_atencion then
    insert into public.historial_orden (orden_id, usuario_id, campo, valor_anterior, valor_nuevo)
    values (new.id, auth.uid(), 'Dirección', old.direccion_atencion, new.direccion_atencion);
  end if;

  if new.telefono_contacto is distinct from old.telefono_contacto then
    insert into public.historial_orden (orden_id, usuario_id, campo, valor_anterior, valor_nuevo)
    values (new.id, auth.uid(), 'Teléfono', old.telefono_contacto, new.telefono_contacto);
  end if;

  return new;
end;
$$;

revoke execute on function public.registrar_cambio_orden() from public, anon, authenticated;

drop trigger if exists ordenes_historial_cambios on public.ordenes;
create trigger ordenes_historial_cambios
  after insert or update of estado, tecnico_id, direccion_atencion, telefono_contacto
  on public.ordenes
  for each row execute function public.registrar_cambio_orden();

-- Órdenes que ya existían: se reconstruye su línea de estados desde historial_estados
-- (solo la primera vez, mientras no haya ningún cambio de estado registrado).
insert into public.historial_orden (orden_id, usuario_id, campo, valor_anterior, valor_nuevo, motivo, fecha)
select h.entidad_id, p.id, 'Estado', h.estado_anterior, h.estado_nuevo,
       case when h.estado_nuevo = 'Cancelada' then o.motivo_cancelacion end,
       h.fecha
from public.historial_estados h
join public.ordenes o on o.id = h.entidad_id
left join public.perfiles p on p.id = h.usuario_id
where h.entidad = 'orden'
  and not exists (select 1 from public.historial_orden where campo = 'Estado');

-- ---------------------------------------------------------------------
-- HU27 · Avisos al cliente por cambios de estado de su orden.
-- Canal: bandeja dentro de la app (sin correo ni SMS).
-- ---------------------------------------------------------------------
create table if not exists public.avisos (
  id           bigserial primary key,
  cliente_id   uuid not null references public.clientes (id) on delete cascade,
  orden_id     uuid references public.ordenes (id),
  estado_nuevo text not null,
  mensaje      text not null,
  leido        boolean not null default false,
  fecha        timestamptz not null default now()
);

create index if not exists avisos_cliente_idx on public.avisos (cliente_id, fecha desc);

alter table public.avisos enable row level security;

drop policy if exists avisos_ver on public.avisos;
create policy avisos_ver on public.avisos for select to authenticated
  using (cliente_id = public.mi_cliente_id());

-- El cliente solo puede marcar sus avisos como leídos (nada más).
drop policy if exists avisos_marcar_leido on public.avisos;
create policy avisos_marcar_leido on public.avisos for update to authenticated
  using (cliente_id = public.mi_cliente_id())
  with check (cliente_id = public.mi_cliente_id());

revoke insert, update, delete on public.avisos from anon, authenticated;
grant update (leido) on public.avisos to authenticated;

-- Un aviso por cada cambio relevante de estado; si el estado no cambia, no hay aviso.
create or replace function public.generar_aviso_cliente()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cliente uuid;
begin
  if new.estado is not distinct from old.estado
     or new.estado::text not in ('Asignada', 'En atención', 'Cerrada', 'Cancelada') then
    return new;
  end if;

  select a.cliente_id into v_cliente from public.averias a where a.id = new.averia_id;
  if v_cliente is null then
    return new;
  end if;

  insert into public.avisos (cliente_id, orden_id, estado_nuevo, mensaje)
  values (
    v_cliente,
    new.id,
    new.estado::text,
    'Tu orden ' || new.codigo || ' cambió a estado «' || new.estado::text || '».'
  );
  return new;
end;
$$;

revoke execute on function public.generar_aviso_cliente() from public, anon, authenticated;

drop trigger if exists ordenes_aviso_cliente on public.ordenes;
create trigger ordenes_aviso_cliente
  after update of estado on public.ordenes
  for each row execute function public.generar_aviso_cliente();

commit;
