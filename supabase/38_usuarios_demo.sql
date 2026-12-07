-- Usuarios de demostración: tecnico3..12, cliente3..12 y agente3..12 (@demo.com, contraseña Siempre123).
-- Ejecutar en el SQL Editor de Supabase, después del script 37 (se puede volver a ejecutar sin problema).
--   · Los técnicos quedan activos, con 2 zonas cada uno y máximo de 3 órdenes.
--   · Los clientes 5, 8 y 11 son empresas (RUC de 11 dígitos); el resto son personas (DNI de 8 dígitos).
--   · Todos los nombres, documentos y teléfonos son inventados.
begin;

create or replace function pg_temp.crear_usuario(p_correo text, p_nombre text, p_rol text)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
begin
  select id into v_id from auth.users where email = p_correo;
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_correo,
      extensions.crypt('Siempre123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('nombre_completo', p_nombre, 'rol', p_rol),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text,
      jsonb_build_object('sub', v_id::text, 'email', p_correo, 'email_verified', true),
      'email', now(), now(), now());
  end if;
  update public.perfiles
  set rol = p_rol::public.rol_usuario, nombre_completo = p_nombre, correo = p_correo
  where id = v_id;
  return v_id;
end;
$$;

do $$
declare
  nombres_tecnico text[] := array[
    'Luis Alberto Vega Salinas', 'Marcos Antonio Rey Huamán', 'Patricia Elena Núñez Cabrera',
    'José Manuel Ríos Zavaleta', 'Karen Milagros Díaz Linares', 'Óscar David Peralta Mejía',
    'Sandra Beatriz Cueva Alva', 'Víctor Hugo Lozano Prado', 'Gladys Noemí Arce Tello',
    'Renzo Alexis Cortez Burgos'];
  nombres_cliente text[] := array[
    'Elena Patricia Urbina Sáenz', 'Julio César Rimarachín Vera', 'Ferretería El Constructor S.A.C.',
    'Marta Isabel Pinedo León', 'Andrés Felipe Chávarry Díaz', 'Distribuidora Andina E.I.R.L.',
    'Verónica Lucía Horna Castro', 'Daniel Ricardo Llanos Paz', 'Servicios Generales Pacífico S.A.C.',
    'Teresa Milagros Gil Cárdenas'];
  nombres_agente text[] := array[
    'Claudia Rosario Medina Solano', 'Ítalo Fabián Guerra Neyra', 'Lorena Vanessa Cruz Ávila',
    'Mauricio Javier Salas Roncal', 'Natalia Estefanía Bazán Ruiz', 'Gustavo Adolfo Paredes Lino',
    'Yesenia Carolina Mori Quiroz', 'Rafael Enrique Tapia Gamboa', 'Silvia Paola Cerna Ibáñez',
    'Walter Joel Zárate Mendo'];
  direcciones text[] := array[
    'Av. España 1820', 'Calle Los Cedros 145', 'Jr. Ayacucho 622', 'Av. Larco 1105', 'Calle Mercurio 330',
    'Av. Perú 870', 'Jr. Orbegoso 415', 'Av. Mansiche 2040', 'Calle San Martín 289', 'Av. Fátima 1260'];
  zonas int[];
  i int;
  v_perfil uuid;
  v_correo text;
  v_zona int;
begin
  select array_agg(id order by id) into zonas from public.zonas;
  if zonas is null then
    raise exception 'Primero crea las zonas (script 03).';
  end if;

  for i in 3..12 loop
    -- Técnicos (con 2 zonas cada uno)
    v_correo := 'tecnico' || i || '@demo.com';
    v_perfil := pg_temp.crear_usuario(v_correo, nombres_tecnico[i - 2], 'tecnico');
    insert into public.tecnicos (nombre_completo, dni, telefono, correo, estado, max_ordenes, perfil_id)
    values (nombres_tecnico[i - 2], '480000' || lpad(i::text, 2, '0'), '9480000' || lpad(i::text, 2, '0'),
            v_correo, 'Activo', 3, v_perfil)
    on conflict (dni) do update
      set nombre_completo = excluded.nombre_completo, correo = excluded.correo,
          perfil_id = excluded.perfil_id, estado = 'Activo';
    insert into public.tecnico_zonas (tecnico_id, zona_id)
    select t.id, zonas[((i - 3 + k) % cardinality(zonas)) + 1]
    from public.tecnicos t, generate_series(0, 1) as k
    where t.dni = '480000' || lpad(i::text, 2, '0')
    on conflict do nothing;

    -- Clientes: 5, 8 y 11 son empresas con RUC
    v_correo := 'cliente' || i || '@demo.com';
    v_perfil := pg_temp.crear_usuario(v_correo, nombres_cliente[i - 2], 'cliente');
    v_zona := zonas[((i - 3) % cardinality(zonas)) + 1];
    insert into public.clientes (nombre_completo, documento, telefono, correo, direccion, zona_id, perfil_id)
    values (
      nombres_cliente[i - 2],
      case when i in (5, 8, 11) then '20610000' || lpad(i::text, 3, '0') else '810000' || lpad(i::text, 2, '0') end,
      '9650000' || lpad(i::text, 2, '0'), v_correo, direcciones[i - 2], v_zona, v_perfil)
    on conflict (documento) do update
      set nombre_completo = excluded.nombre_completo, correo = excluded.correo,
          perfil_id = excluded.perfil_id;

    -- Agentes del call center
    perform pg_temp.crear_usuario('agente' || i || '@demo.com', nombres_agente[i - 2], 'agente');
  end loop;
end;
$$;

commit;
