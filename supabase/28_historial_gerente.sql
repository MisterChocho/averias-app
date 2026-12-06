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
-- HU29 · El registro de los cambios (estado, técnico, fecha y franja de la visita)
-- lo hace solamente 29_historial_orden.sql. Este archivo ya no crea ningún trigger:
-- si lo creara, cada cambio de técnico o de estado quedaría guardado dos veces.
-- Se retiran los restos de la versión anterior por si se habían creado.
-- ---------------------------------------------------------------------
drop trigger if exists ordenes_historial_cambios on public.ordenes;
drop function if exists public.registrar_cambio_orden();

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