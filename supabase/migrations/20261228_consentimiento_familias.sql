-- Consentimiento digital de la familia para Mi espacio (Ley 29733)
alter table public.cons_pacientes
  add column if not exists familia_consent_at timestamptz,
  add column if not exists familia_consent_por uuid,
  add column if not exists familia_consent jsonb;

-- La familia solo ve datos si acepto
create or replace function private.cons_mi_paciente(pid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cons_pacientes p where p.id = pid and p.familia_id = (select auth.uid()) and p.portal_activo and p.familia_consent_at is not null)
$$;

-- mi_espacio devuelve solo los hijos con consentimiento (se reutiliza la funcion actual como base)
do $$ begin
  if to_regprocedure('private.mi_espacio_base()') is null then
    alter function public.mi_espacio() set schema private;
    alter function private.mi_espacio() rename to mi_espacio_base;
  end if;
end $$;
revoke all on function private.mi_espacio_base() from public, anon, authenticated;

create or replace function public.mi_espacio() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(t.e order by t.ord), '[]'::jsonb)
  from jsonb_array_elements(private.mi_espacio_base()) with ordinality as t(e, ord)
  where exists (select 1 from public.cons_pacientes p
                where p.id = (t.e->>'id')::uuid and p.familia_id = (select auth.uid()) and p.familia_consent_at is not null)
$$;

-- Hijos que aun esperan que la familia acepte
create or replace function public.fam_consentimiento() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nombre', p.nombre) order by p.nombre), '[]'::jsonb)
  from public.cons_pacientes p
  where p.familia_id = (select auth.uid()) and p.portal_activo and p.familia_consent_at is null
$$;

-- La familia acepta: quien, que marco y cuando
create or replace function public.fam_consentir(p_autoriza boolean, p_apoderado boolean, p_mi_espacio boolean default false, p_correo boolean default false, p_whatsapp boolean default false)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if (select auth.uid()) is null then raise exception 'Sin permiso'; end if;
  if not coalesce(p_autoriza, false) or not coalesce(p_apoderado, false) then raise exception 'Marca las dos casillas obligatorias.'; end if;
  update public.cons_pacientes
     set familia_consent_at = now(), familia_consent_por = (select auth.uid()),
         familia_consent = jsonb_build_object('version', '2026-12', 'autoriza', true, 'apoderado', true,
           'mi_espacio', coalesce(p_mi_espacio, false), 'correo', coalesce(p_correo, false), 'whatsapp', coalesce(p_whatsapp, false))
   where familia_id = (select auth.uid()) and portal_activo and familia_consent_at is null;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.fam_consentimiento(), public.fam_consentir(boolean, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.fam_consentimiento(), public.fam_consentir(boolean, boolean, boolean, boolean, boolean), public.mi_espacio() to authenticated;

-- Si Tatiana vincula otra cuenta familiar, el consentimiento vuelve a pedirse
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
  update public.cons_pacientes set
    familia_consent_at = case when familia_id is distinct from uid then null else familia_consent_at end,
    familia_consent_por = case when familia_id is distinct from uid then null else familia_consent_por end,
    familia_consent = case when familia_id is distinct from uid then null else familia_consent end,
    familia_id = uid, portal_activo = true, portal_consent_at = now(),
    email_familia = coalesce(email_familia, lower(trim(p_email))) where id = p_paciente;
end $$;
