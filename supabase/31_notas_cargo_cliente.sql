-- Aplicar antes de publicar la pantalla de la nota de cargo.
begin;

create schema if not exists orsted_privado;
revoke all on schema orsted_privado from public, anon;
grant usage on schema orsted_privado to authenticated;

create or replace function orsted_privado.notas_cargo_cliente(p_cargo_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(nota) order by nota.creado_en desc, nota.id desc), '[]'::jsonb)
  from (
    select c.id, c.codigo_orden, c.motivo, c.importe, c.creado_en,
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

create or replace function public.listar_notas_cargo(p_cargo_id uuid)
returns jsonb
language sql stable security invoker set search_path = ''
as $$ select orsted_privado.notas_cargo_cliente(p_cargo_id) $$;

revoke execute on function orsted_privado.notas_cargo_cliente(uuid) from public, anon;
revoke execute on function public.listar_notas_cargo(uuid) from public, anon;
grant execute on function orsted_privado.notas_cargo_cliente(uuid) to authenticated;
grant execute on function public.listar_notas_cargo(uuid) to authenticated;

commit;
