-- Aplicar después de publicar la lectura de notas mediante listar_notas_cargo.
begin;

drop policy if exists cargos_fuera_garantia_leer on public.cargos_fuera_garantia;
create policy cargos_fuera_garantia_leer on public.cargos_fuera_garantia for select to authenticated
  using ((select public.rol_actual()) = 'gerente');

commit;
