-- =====================================================================
-- 28 · HU29 (historial de cambios de la orden)
-- Frontend: Sneider Araneda (JOJO-238)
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

commit;
