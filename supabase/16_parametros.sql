-- =====================================================================
-- HU21 · Consultar tiempos promedio de atención por etapa
-- JOJO-187 Crear Base de Datos (1 de 2: tabla de parámetros)
-- Ejecutar UNA vez en Supabase > SQL Editor, después de 01 a 15, y ANTES de 17_funciones_tiempos.sql.
-- Es seguro volver a ejecutarlo (usa "if not exists", "create or replace" y "drop ... if exists").
-- =====================================================================


-- 1. Tabla
create table if not exists public.parametros (
  clave           text primary key
                  check (clave in ('meta_horas_solucion', 'umbral_horas_vencida')),
  valor           numeric not null check (valor > 0),
  actualizado_por uuid references public.perfiles (id),
  actualizado_el  timestamptz not null default now()
);


-- 2. Seguridad: lectura para el personal y ninguna política de escritura
alter table public.parametros enable row level security;

drop policy if exists param_ver on public.parametros;
create policy param_ver on public.parametros for select to authenticated
  using (public.es_personal());


-- ---------------------------------------------------------------------
-- 3. Guardar un parámetro (solo el gerente)
--    * Solo acepta las claves meta_horas_solucion y umbral_horas_vencida.
--    * El valor debe ser mayor que cero.
--    * Si la clave ya existe, la actualiza (upsert) y guarda quién y cuándo la cambió.
--    Es security definer porque la tabla no tiene políticas de escritura: la propia función
--    comprueba que quien llama sea gerente, y es la única forma de modificar la tabla.
-- ---------------------------------------------------------------------
create or replace function public.guardar_parametro(
  p_clave text,
  p_valor numeric
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_es_meta boolean := (p_clave = 'meta_horas_solucion');
begin
  if public.rol_actual() is distinct from 'gerente' then
    raise exception '%', case when v_es_meta
                              then 'Solo el gerente puede cambiar la meta.'
                              else 'Solo el gerente puede cambiar este parámetro.' end;
  end if;

  if p_clave is null or p_clave not in ('meta_horas_solucion', 'umbral_horas_vencida') then
    raise exception 'El parámetro indicado no es válido.';
  end if;

  if p_valor is null or p_valor <= 0 then
    raise exception '%', case when v_es_meta
                              then 'La meta debe ser mayor que cero.'
                              else 'El valor debe ser mayor que cero.' end;
  end if;

  insert into public.parametros (clave, valor, actualizado_por, actualizado_el)
  values (p_clave, p_valor, auth.uid(), now())
  on conflict (clave) do update
    set valor           = excluded.valor,
        actualizado_por = excluded.actualizado_por,
        actualizado_el  = excluded.actualizado_el;
end;
$$;

revoke execute on function public.guardar_parametro(text, numeric) from public, anon;
grant  execute on function public.guardar_parametro(text, numeric) to authenticated;