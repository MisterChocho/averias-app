-- Órdenes de demostración: una avería con orden «Pendiente» para cada cliente demo (cliente3..12),
-- con visita mañana o pasado mañana, para que los técnicos demo tengan qué tomar en la presentación.
-- Ejecutar en el SQL Editor de Supabase, después del script 38 (se puede volver a ejecutar sin problema:
-- no repite las que ya existen). Todas las descripciones empiezan con «[DEMO]».
--   · Clientes 3 y 4 comparten fecha y franja, igual que 5 y 6: sirven para mostrar que un técnico
--     no puede tomar dos órdenes en la misma fecha y franja.
begin;

do $$
declare
  v_agente uuid;
  v_hoy date := (now() at time zone 'America/Lima')::date;
  v_tipos int[];
  v_descripciones text[] := array[
    'El router no enciende y el cliente ya probó otro tomacorriente.',
    'El cable coaxial quedó cortado después de una obra en la vereda.',
    'La instalación del decodificador quedó floja y la señal se corta.',
    'No hay conexión desde ayer y el router muestra una luz roja.',
    'El cable de fibra está doblado en la entrada del local.',
    'La instalación del segundo punto de red quedó mal terminada.',
    'El router se reinicia solo varias veces al día.',
    'El cable del poste hacia la casa está dañado.',
    'La caja de conexión del patio quedó suelta.',
    'El router se calienta y deja de dar internet.'];
  i int;
  v_cliente uuid;
  v_averia uuid;
begin
  select id into v_agente from public.perfiles where correo = 'agente3@demo.com';
  if v_agente is null then
    raise exception 'Primero ejecuta el script 38 (usuarios demo).';
  end if;

  -- Las reglas de la base de datos exigen que un agente programe la visita: se actúa en su nombre solo en esta transacción.
  perform set_config('request.jwt.claim.sub', v_agente::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_agente, 'role', 'authenticated')::text, true);

  select array_agg(id order by id) into v_tipos
  from public.tipos_averia where requiere_tecnico and activo;
  if v_tipos is null then
    raise exception 'No hay tipos de avería que requieran técnico.';
  end if;

  for i in 3..12 loop
    select c.id into v_cliente
    from public.clientes c join public.perfiles p on p.id = c.perfil_id
    where p.correo = 'cliente' || i || '@demo.com';
    continue when v_cliente is null;
    continue when exists (
      select 1 from public.averias a where a.cliente_id = v_cliente and a.descripcion like '[DEMO]%');

    insert into public.averias (cliente_id, tipo_averia_id, descripcion, estado, canal, agente_id)
    values (v_cliente, v_tipos[((i - 3) % cardinality(v_tipos)) + 1],
            '[DEMO] ' || v_descripciones[i - 2], 'No resuelta', 'call_center', v_agente)
    returning id into v_averia;

    insert into public.ordenes (averia_id, direccion_atencion, telefono_contacto, fecha_visita, franja, agente_id)
    select v_averia, c.direccion, c.telefono,
           v_hoy + case when i >= 7 then 2 else 1 end,
           case when i in (3, 4, 7, 8) then 'Mañana' else 'Tarde' end,
           v_agente
    from public.clientes c where c.id = v_cliente;
  end loop;
end;
$$;

commit;
