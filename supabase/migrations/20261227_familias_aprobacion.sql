-- Las cuentas que se registran como "familia" empiezan como "publico" y quedan marcadas
-- para que la administradora las apruebe. Las cuentas creadas desde el panel siguen igual.
-- Se puede ejecutar mas de una vez sin problema.

alter table public.profiles add column if not exists pidio_familia boolean not null default false;

create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        fn text := nullif(btrim(m->>'first_names'), '');
        ln text := nullif(btrim(m->>'last_names'), '');
        por_admin boolean := coalesce(new.raw_app_meta_data->>'created_by_admin', 'false') = 'true';
        quiere boolean := coalesce(m->>'account_type', '') = 'familia';
        r text := case when quiere and por_admin then 'familia' else 'publico' end;
begin
  insert into public.profiles (id, full_name, first_names, last_names, role, pidio_familia, dni, birth_date, phone, address, district, city, address_ref, place_id, lat, lng, terms_accepted_at, must_change_password)
  values (
    new.id,
    coalesce(nullif(btrim(concat_ws(' ', fn, ln)), ''), m->>'full_name'),
    fn, ln, r, (quiere and not por_admin),
    nullif(m->>'dni',''),
    nullif(m->>'birth_date','')::date,
    nullif(m->>'phone',''),
    nullif(btrim(m->>'address'),''),
    nullif(btrim(m->>'district'),''),
    nullif(btrim(m->>'city'),''),
    nullif(btrim(m->>'address_ref'),''),
    nullif(m->>'place_id',''),
    nullif(m->>'lat','')::double precision,
    nullif(m->>'lng','')::double precision,
    case when coalesce(m->>'terms_accepted','false') = 'true' then now() end,
    coalesce(m->>'must_change_password','false') = 'true');
  return new;
end $$;

-- Cuentas creadas por la administradora: se marcan para que conserven el tipo elegido
create or replace function public.admin_create_user(p_email text, p_first text, p_last text, p_phone text, p_dni text, p_district text, p_type text, p_password text, p_must_change boolean)
returns uuid language plpgsql security definer set search_path to '' as $$
declare uid uuid := gen_random_uuid(); em text := lower(btrim(coalesce(p_email,''))); inst uuid;
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'El correo no es válido.'; end if;
  if p_type not in ('familia','publico') then raise exception 'Elige el tipo de cuenta.'; end if;
  if length(btrim(coalesce(p_first,''))) < 2 or length(btrim(coalesce(p_last,''))) < 2 then raise exception 'Escribe nombres y apellidos.'; end if;
  if length(coalesce(p_password,'')) < 8 or p_password !~ '[A-Za-z]' or p_password !~ '[0-9]' then
    raise exception 'La contraseña temporal debe tener al menos 8 caracteres, con letras y números.'; end if;
  if nullif(p_phone,'') is not null and p_phone !~ '^9[0-9]{8}$' then raise exception 'El teléfono debe tener 9 dígitos y empezar con 9.'; end if;
  if nullif(p_dni,'') is not null and p_dni !~ '^[0-9]{8}$' then raise exception 'El DNI debe tener 8 números.'; end if;
  if exists (select 1 from auth.users where lower(email) = em) then raise exception 'Ya existe una cuenta con ese correo.'; end if;
  select instance_id into inst from auth.users limit 1;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, reauthentication_token)
  values (coalesce(inst,'00000000-0000-0000-0000-000000000000'), uid, 'authenticated', 'authenticated', em,
      extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"],"created_by_admin":"true"}'::jsonb,
      jsonb_build_object('first_names', btrim(p_first), 'last_names', btrim(p_last), 'phone', nullif(p_phone,''),
        'dni', nullif(p_dni,''), 'district', nullif(btrim(coalesce(p_district,'')),''), 'account_type', p_type,
        'terms_accepted', 'false', 'must_change_password', coalesce(p_must_change,false)::text, 'email_verified', true),
      now(), now(), '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, 'email',
      jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true, 'phone_verified', false),
      now(), now(), now());
  insert into public.admin_log(admin_id, action, target, detail) values (auth.uid(), 'crear_cuenta', uid, p_type);
  return uid;
end $$;

-- Al dar el rol de familia se quita la marca de solicitud
create or replace function public.admin_set_role(target_email text, new_role text) returns void
language plpgsql security definer set search_path to '' as $$
declare tid uuid;
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  if new_role not in ('admin','familia','publico') then raise exception 'Tipo de cuenta no válido'; end if;
  select id into tid from auth.users where lower(email) = lower(trim(target_email));
  if tid is null then raise exception 'No existe una cuenta con ese correo. Pídele que primero cree su cuenta.'; end if;
  if tid = auth.uid() and new_role <> 'admin' then raise exception 'No puedes quitarte tu propio acceso'; end if;
  if new_role <> 'admin' and (select role from public.profiles where id = tid) = 'admin'
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'Debe quedar al menos una administradora';
  end if;
  update public.profiles set role = new_role, pidio_familia = case when new_role = 'publico' then pidio_familia else false end where id = tid;
  insert into public.admin_log(admin_id, action, target, detail) values (auth.uid(), 'rol', tid, new_role);
end $$;

-- Listado de usuarios con la marca de solicitud
drop function if exists public.admin_list_users();
create function public.admin_list_users()
returns table(id uuid, email text, full_name text, role text, created_at timestamptz, banned_until timestamptz, confirmed boolean, pidio_familia boolean)
language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.created_at, u.banned_until, (u.email_confirmed_at is not null), p.pidio_familia
    from public.profiles p join auth.users u on u.id = p.id
    order by p.created_at desc;
end $$;
revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Al activar Mi espacio, la cuenta que pidio ser familia se aprueba sola
create or replace function public.cons_vincular(p_paciente uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid; r text; pidio boolean;
begin
  if not private.cons_ve_paciente(p_paciente) then raise exception 'Sin permiso'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(p_email));
  if uid is null then raise exception 'No existe una cuenta con ese correo. Pide a la familia que cree su cuenta primero.'; end if;
  select role, pidio_familia into r, pidio from public.profiles where id = uid;
  if r = 'publico' and pidio then
    update public.profiles set role = 'familia', pidio_familia = false where id = uid;
    r := 'familia';
  end if;
  if r is distinct from 'familia' then raise exception 'La cuenta debe ser de tipo Familia (se cambia en Usuarios).'; end if;
  update public.cons_pacientes set familia_id = uid, portal_activo = true, portal_consent_at = now(),
    email_familia = coalesce(email_familia, lower(trim(p_email))) where id = p_paciente;
end $$;
