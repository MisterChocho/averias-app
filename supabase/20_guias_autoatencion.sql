
-- =========================================================
-- JOJO-145 · HU15 - Guías de autoatención
-- =========================================================

begin;

-- Reutilizar las tablas existentes de HU04 y HU15.
-- public.guias
-- public.guia_pasos

-- Habilitar seguridad a nivel de filas.
alter table public.guias
enable row level security;

alter table public.guia_pasos
enable row level security;

-- Política de lectura de guías.
drop policy if exists guias_ver
on public.guias;

create policy guias_ver
on public.guias
for select
to authenticated
using (true);

-- Política de lectura de los pasos.
drop policy if exists pasos_ver
on public.guia_pasos;

create policy pasos_ver
on public.guia_pasos
for select
to authenticated
using (true);

-- Permisos de lectura.
grant select on public.guias
to authenticated;

grant select on public.guia_pasos
to authenticated;

commit;
