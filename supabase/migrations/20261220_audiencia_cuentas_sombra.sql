-- Vincorai: tipos de cuenta (familia / público), audiencia por material, sección Maestra sombra,
-- creación de cuentas por la administradora y descargas protegidas por audiencia.

-- 1) Tipos de cuenta
alter table public.profiles drop constraint if exists profiles_role_check;
update public.profiles set role = 'publico' where role = 'cliente';
alter table public.profiles add constraint profiles_role_check check (role in ('admin','familia','publico'));
alter table public.profiles alter column role set default 'publico';
alter table public.profiles add column if not exists must_change_password boolean not null default false;

create or replace function private.is_familia() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('familia','admin'));
$$;

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        fn text := nullif(btrim(m->>'first_names'), '');
        ln text := nullif(btrim(m->>'last_names'), '');
        r text := case when m->>'account_type' = 'familia' then 'familia' else 'publico' end;
begin
  insert into public.profiles (id, full_name, first_names, last_names, role, dni, birth_date, phone, address, district, city, address_ref, place_id, lat, lng, terms_accepted_at, must_change_password)
  values (
    new.id,
    coalesce(nullif(btrim(concat_ws(' ', fn, ln)), ''), m->>'full_name'),
    fn, ln, r,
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

-- 2) Maestra sombra + audiencia
create table if not exists public.shadow_areas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  blurb text not null default '',
  icon text not null default 'extension',
  tone text not null default 't-honey',
  sort int not null default 0
);
alter table public.shadow_areas enable row level security;
drop policy if exists shadow_areas_read on public.shadow_areas;
create policy shadow_areas_read on public.shadow_areas for select to anon, authenticated using (true);
drop policy if exists shadow_areas_admin on public.shadow_areas;
create policy shadow_areas_admin on public.shadow_areas for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
insert into public.shadow_areas (slug, name, blurb, icon, tone, sort) values
 ('comunicacion','Comunicación','Lenguaje, comprensión y expresión','forum','t-honey',1),
 ('matematica','Matemática','Números, formas y resolución de problemas','calculate','t-sage',2),
 ('ciencia-ambiente','Ciencia y Ambiente','Cuerpo, seres vivos y entorno','eco','t-coral',3)
on conflict (slug) do nothing;

alter table public.products add column if not exists audience text not null default 'publico';
alter table public.products add column if not exists section text not null default 'terapia';
alter table public.products add column if not exists shadow_area_id uuid references public.shadow_areas(id) on delete restrict;
alter table public.products drop constraint if exists products_audience_chk;
alter table public.products add constraint products_audience_chk check (audience in ('publico','familia'));
alter table public.products drop constraint if exists products_section_chk;
alter table public.products add constraint products_section_chk check (section in ('terapia','sombra'));
alter table public.products drop constraint if exists products_sombra_area_chk;
alter table public.products add constraint products_sombra_area_chk check (section = 'terapia' or shadow_area_id is not null);
create index if not exists products_shadow_area_idx on public.products (shadow_area_id);

-- 3) Lo privado no sale de la base para quien no es familia
drop policy if exists products_read on public.products;
create policy products_read on public.products for select to public
  using ((is_published and (audience = 'publico' or (select private.is_familia()))) or (select private.is_admin()));

create or replace function public.locked_count() returns int
language sql stable security definer set search_path = public as $$
  select case when (select private.is_familia()) then 0
    else (select count(*)::int from public.products where is_published and audience = 'familia') end;
$$;
grant execute on function public.locked_count() to anon, authenticated;

create or replace function private.owns_product(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.order_items oi
    join public.orders o on o.id = oi.order_id
    join public.products pr on pr.id = oi.product_id
    where oi.product_id = p and o.user_id = (select auth.uid()) and o.status in ('paid','free')
      and (pr.audience = 'publico' or (select private.is_familia())));
$$;

create or replace function public.acquire_product(p_product uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pay boolean; prod public.products; oid uuid;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select coalesce((value)::text::boolean, false) into pay from public.site_settings where key = 'payments_enabled';
  select * into prod from public.products where id = p_product and is_published;
  if not found then raise exception 'product_not_found'; end if;
  if prod.audience = 'familia' and not private.is_familia() then
    raise exception 'Este material es solo para cuentas de familia.';
  end if;
  select o.id into oid from public.orders o join public.order_items oi on oi.order_id = o.id
    where o.user_id = uid and oi.product_id = p_product and o.status in ('paid','free') limit 1;
  if oid is not null then return oid; end if;
  if prod.status = 'agotado' then raise exception 'Este material está agotado por ahora.'; end if;
  if coalesce(pay, false) and not prod.is_free then raise exception 'payment_required'; end if;
  insert into public.orders (user_id, status, total_cents, currency) values (uid, 'free', 0, prod.currency) returning id into oid;
  insert into public.order_items (order_id, product_id, price_cents) values (oid, p_product, 0);
  return oid;
end $$;

-- 4) Administración de cuentas
create or replace function public.admin_set_role(target_email text, new_role text) returns void
language plpgsql security definer set search_path = '' as $$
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
  update public.profiles set role = new_role where id = tid;
  insert into public.admin_log(admin_id, action, target, detail) values (auth.uid(), 'rol', tid, new_role);
end $$;

create or replace function public.admin_create_user(
  p_email text, p_first text, p_last text, p_phone text, p_dni text, p_district text,
  p_type text, p_password text, p_must_change boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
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
      '{"provider":"email","providers":["email"]}'::jsonb,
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

create or replace function public.clear_must_change() returns void
language sql security definer set search_path = public as $$
  update public.profiles set must_change_password = false where id = (select auth.uid());
$$;
grant execute on function public.clear_must_change() to authenticated;
revoke execute on function public.clear_must_change() from anon, public;
