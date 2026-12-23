-- Consultorio fases 2 a 5: Mi espacio (familias), tareas, pagos con comprobante,
-- avisos y varias psicólogas con privacidad. Ejecutar DESPUÉS de 20261224_consultorio.sql.

-- ---------- columnas nuevas ----------
alter table public.cons_psicologas add column if not exists profile_id uuid references public.profiles(id) on delete set null;
create unique index if not exists cons_psicologas_profile_uk on public.cons_psicologas (profile_id) where profile_id is not null;

alter table public.cons_pacientes
  add column if not exists portal_activo boolean not null default false,
  add column if not exists portal_consent_at timestamptz,
  add column if not exists email_familia text check (email_familia is null or (char_length(email_familia) <= 160 and email_familia like '%@%.%')),
  add column if not exists cierre_enviado_at timestamptz;
alter table public.cons_sesiones
  add column if not exists cambio_pedido boolean not null default false,
  add column if not exists cambio_motivo text check (cambio_motivo is null or char_length(cambio_motivo) <= 200),
  add column if not exists recordatorio_at timestamptz;

create table if not exists public.cons_tareas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  paciente_id uuid not null references public.cons_pacientes(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  titulo text not null check (char_length(titulo) between 2 and 160),
  indicaciones text check (indicaciones is null or char_length(indicaciones) <= 1000),
  vence date,
  respuesta text check (respuesta in ('hecho','a_medias','no_pudimos')),
  animo text check (animo in ('bien','regular','dificil')),
  comentario text check (comentario is null or char_length(comentario) <= 500),
  respondida_at timestamptz,
  revisada boolean not null default false
);
create index if not exists cons_tareas_pac_idx on public.cons_tareas (paciente_id, created_at desc);

create table if not exists public.cons_pagos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  paciente_id uuid not null references public.cons_pacientes(id) on delete cascade,
  concepto text not null check (char_length(concepto) between 2 and 120),
  monto numeric(10,2) not null check (monto > 0 and monto < 100000),
  vence date not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','comprobante','pagado')),
  comprobante_path text check (comprobante_path is null or char_length(comprobante_path) <= 300),
  comprobante_at timestamptz,
  pagado_at timestamptz,
  aviso_at timestamptz
);
create index if not exists cons_pagos_pac_idx on public.cons_pagos (paciente_id, vence);

create table if not exists public.cons_observaciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  paciente_id uuid not null references public.cons_pacientes(id) on delete cascade,
  valor text not null check (valor in ('mucho','poco','aun'))
);
create index if not exists cons_obs_pac_idx on public.cons_observaciones (paciente_id, created_at desc);

-- ---------- ayudas de permisos ----------
create or replace function private.cons_ps_actual() returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.cons_psicologas where profile_id = (select auth.uid()) limit 1
$$;
-- Administración (cuenta sin psicóloga vinculada) ve todos los pacientes; una psicóloga ve solo los suyos.
create or replace function private.cons_ve_paciente(pid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select (select private.is_admin()) and exists (
    select 1 from public.cons_pacientes p
    where p.id = pid and (private.cons_ps_actual() is null or p.psicologa_id = private.cons_ps_actual()))
$$;
-- Lo clínico (notas, metas, tareas): solo la psicóloga a cargo. Si su psicóloga aún no tiene cuenta vinculada, cualquier admin.
create or replace function private.cons_ve_clinico(pid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select (select private.is_admin()) and exists (
    select 1 from public.cons_pacientes p join public.cons_psicologas s on s.id = p.psicologa_id
    where p.id = pid and (s.profile_id is null or s.profile_id = (select auth.uid())))
$$;

-- ---------- políticas ----------
do $$
declare t text;
begin
  foreach t in array array['cons_pacientes','cons_sesiones','cons_metas','cons_notas'] loop
    execute format('drop policy if exists %I on public.%I', t || '_admin', t);
  end loop;
end $$;

drop policy if exists cons_pacientes_p on public.cons_pacientes;
create policy cons_pacientes_p on public.cons_pacientes as permissive for all to authenticated
  using ((select private.is_admin()) and (private.cons_ps_actual() is null or psicologa_id = private.cons_ps_actual()))
  with check ((select private.is_admin()) and (private.cons_ps_actual() is null or psicologa_id = private.cons_ps_actual()));
drop policy if exists cons_sesiones_p on public.cons_sesiones;
create policy cons_sesiones_p on public.cons_sesiones as permissive for all to authenticated
  using (private.cons_ve_paciente(paciente_id)) with check (private.cons_ve_paciente(paciente_id));
drop policy if exists cons_pagos_p on public.cons_pagos;
create policy cons_pagos_p on public.cons_pagos as permissive for all to authenticated
  using (private.cons_ve_paciente(paciente_id)) with check (private.cons_ve_paciente(paciente_id));
do $$
declare t text;
begin
  foreach t in array array['cons_metas','cons_notas','cons_tareas','cons_observaciones'] loop
    execute format('drop policy if exists %I on public.%I', t || '_p', t);
    execute format('create policy %I on public.%I as permissive for all to authenticated using (private.cons_ve_clinico(paciente_id)) with check (private.cons_ve_clinico(paciente_id))', t || '_p', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  execute 'alter table public.cons_pagos enable row level security';
  execute 'grant select, insert, update, delete on public.cons_pagos to authenticated';
end $$;

-- ---------- funciones del equipo ----------
create or replace function public.cons_ocupados(p_desde timestamptz, p_hasta timestamptz)
returns table (inicio timestamptz, fin timestamptz, sala text, psicologa text)
language sql stable security definer set search_path = '' as $$
  select s.inicio, s.fin, s.sala, ps.nombre
  from public.cons_sesiones s join public.cons_psicologas ps on ps.id = s.psicologa_id
  where (select private.is_admin()) and private.cons_ps_actual() is not null
    and s.psicologa_id <> private.cons_ps_actual()
    and s.estado in ('programada','confirmada','realizada')
    and s.inicio >= p_desde and s.inicio < p_hasta
$$;

create or replace function public.cons_vincular(p_paciente uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid; r text;
begin
  if not private.cons_ve_paciente(p_paciente) then raise exception 'Sin permiso'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(p_email));
  if uid is null then raise exception 'No existe una cuenta con ese correo. Pide a la familia que cree su cuenta primero.'; end if;
  select role into r from public.profiles where id = uid;
  if r is distinct from 'familia' then raise exception 'La cuenta debe ser de tipo Familia (se cambia en Usuarios).'; end if;
  update public.cons_pacientes set familia_id = uid, portal_activo = true, portal_consent_at = now(),
    email_familia = coalesce(email_familia, lower(trim(p_email))) where id = p_paciente;
end $$;

create or replace function public.cons_desvincular(p_paciente uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.cons_ve_paciente(p_paciente) then raise exception 'Sin permiso'; end if;
  update public.cons_pacientes set portal_activo = false where id = p_paciente;
end $$;

create or replace function public.cons_reclamar_psicologa(p_ps uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (select private.is_admin()) then raise exception 'Sin permiso'; end if;
  if exists (select 1 from public.cons_psicologas where profile_id = (select auth.uid())) then raise exception 'Tu cuenta ya está vinculada a una psicóloga.'; end if;
  update public.cons_psicologas set profile_id = (select auth.uid()) where id = p_ps and profile_id is null;
  if not found then raise exception 'Esa psicóloga ya tiene una cuenta vinculada.'; end if;
end $$;

create or replace function public.cons_vincular_psicologa(p_ps uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid; r text;
begin
  if not (select private.is_admin()) then raise exception 'Sin permiso'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(p_email));
  if uid is null then raise exception 'No existe una cuenta con ese correo.'; end if;
  select role into r from public.profiles where id = uid;
  if r is distinct from 'admin' then raise exception 'La cuenta debe ser de Equipo admin (se cambia en Usuarios).'; end if;
  if exists (select 1 from public.cons_psicologas where profile_id = uid and id <> p_ps) then raise exception 'Esa cuenta ya está vinculada a otra psicóloga.'; end if;
  update public.cons_psicologas set profile_id = uid where id = p_ps;
end $$;

-- ---------- funciones de la familia ----------
create or replace function private.cons_mi_paciente(pid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cons_pacientes p where p.id = pid and p.familia_id = (select auth.uid()) and p.portal_activo)
$$;

create or replace function public.tiene_espacio() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cons_pacientes p where p.familia_id = (select auth.uid()) and p.portal_activo)
$$;

create or replace function public.mi_espacio() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id, 'nombre', p.nombre, 'edad', p.edad, 'paquete_total', p.paquete_total, 'politica', p.politica_aceptada, 'estado', p.estado,
    'cierre', case when p.estado = 'alta' then p.cierre_mensaje end,
    'realizadas', (select count(*) from public.cons_sesiones s where s.paciente_id = p.id and s.estado = 'realizada'),
    'sesiones', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'inicio', s.inicio, 'fin', s.fin, 'sala', s.sala, 'estado', s.estado, 'cambio', s.cambio_pedido) order by s.inicio), '[]'::jsonb)
                 from public.cons_sesiones s where s.paciente_id = p.id and s.estado in ('programada','confirmada') and s.inicio >= now() - interval '2 hours'),
    'resumenes', (select coalesce(jsonb_agg(jsonb_build_object('fecha', n.created_at, 'texto', n.resumen_familia) order by n.created_at desc), '[]'::jsonb)
                  from (select * from public.cons_notas x where x.paciente_id = p.id and x.publicada and x.resumen_familia is not null order by x.created_at desc limit 10) n),
    'metas', (select coalesce(jsonb_agg(jsonb_build_object('texto', m.texto, 'nivel', m.nivel) order by m.created_at), '[]'::jsonb) from public.cons_metas m where m.paciente_id = p.id),
    'tareas', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'titulo', t.titulo, 'indicaciones', t.indicaciones, 'vence', t.vence,
                 'slug', (select pr.slug from public.products pr where pr.id = t.product_id), 'respuesta', t.respuesta, 'animo', t.animo, 'revisada', t.revisada) order by t.created_at desc), '[]'::jsonb)
               from (select * from public.cons_tareas x where x.paciente_id = p.id order by x.created_at desc limit 30) t),
    'pagos', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'concepto', g.concepto, 'monto', g.monto, 'vence', g.vence, 'estado', g.estado) order by g.vence desc), '[]'::jsonb)
              from (select * from public.cons_pagos x where x.paciente_id = p.id order by x.vence desc limit 20) g),
    'obs', (select o.valor from public.cons_observaciones o where o.paciente_id = p.id and o.created_at > now() - interval '7 days' order by o.created_at desc limit 1)
  ) order by p.nombre), '[]'::jsonb)
  from public.cons_pacientes p where p.familia_id = (select auth.uid()) and p.portal_activo
$$;

create or replace function public.fam_sesion(p_sesion uuid, p_accion text, p_motivo text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.cons_sesiones;
begin
  select * into s from public.cons_sesiones where id = p_sesion;
  if s.id is null or not private.cons_mi_paciente(s.paciente_id) then raise exception 'Sin permiso'; end if;
  if s.inicio < now() then raise exception 'Esa sesión ya pasó.'; end if;
  if p_accion = 'confirmar' then
    update public.cons_sesiones set estado = 'confirmada' where id = p_sesion and estado = 'programada';
  elsif p_accion = 'cambio' then
    update public.cons_sesiones set cambio_pedido = true, cambio_motivo = left(nullif(trim(coalesce(p_motivo, '')), ''), 200) where id = p_sesion and estado in ('programada','confirmada');
  else raise exception 'Acción no válida'; end if;
end $$;

create or replace function public.fam_tarea(p_tarea uuid, p_respuesta text, p_animo text, p_comentario text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid;
begin
  select paciente_id into pid from public.cons_tareas where id = p_tarea;
  if pid is null or not private.cons_mi_paciente(pid) then raise exception 'Sin permiso'; end if;
  if p_respuesta not in ('hecho','a_medias','no_pudimos') or (p_animo is not null and p_animo not in ('bien','regular','dificil')) then raise exception 'Respuesta no válida'; end if;
  update public.cons_tareas set respuesta = p_respuesta, animo = p_animo, comentario = left(nullif(trim(coalesce(p_comentario, '')), ''), 500), respondida_at = now(), revisada = false where id = p_tarea;
end $$;

create or replace function public.fam_comprobante(p_pago uuid, p_path text) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid;
begin
  select paciente_id into pid from public.cons_pagos where id = p_pago;
  if pid is null or not private.cons_mi_paciente(pid) then raise exception 'Sin permiso'; end if;
  if p_path is null or split_part(p_path, '/', 1) <> (select auth.uid())::text or char_length(p_path) > 300 then raise exception 'Archivo no válido'; end if;
  update public.cons_pagos set estado = 'comprobante', comprobante_path = p_path, comprobante_at = now() where id = p_pago and estado <> 'pagado';
end $$;

create or replace function public.fam_observacion(p_paciente uuid, p_valor text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.cons_mi_paciente(p_paciente) or p_valor not in ('mucho','poco','aun') then raise exception 'Sin permiso'; end if;
  insert into public.cons_observaciones (paciente_id, valor) values (p_paciente, p_valor);
end $$;

create or replace function public.fam_politica(p_paciente uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.cons_mi_paciente(p_paciente) then raise exception 'Sin permiso'; end if;
  update public.cons_pacientes set politica_aceptada = true where id = p_paciente;
end $$;

revoke all on function public.cons_ocupados(timestamptz, timestamptz), public.cons_vincular(uuid, text), public.cons_desvincular(uuid),
  public.cons_reclamar_psicologa(uuid), public.cons_vincular_psicologa(uuid, text), public.tiene_espacio(), public.mi_espacio(), public.fam_sesion(uuid, text, text),
  public.fam_tarea(uuid, text, text, text), public.fam_comprobante(uuid, text), public.fam_observacion(uuid, text), public.fam_politica(uuid) from public, anon;
grant execute on function public.cons_ocupados(timestamptz, timestamptz), public.cons_vincular(uuid, text), public.cons_desvincular(uuid),
  public.cons_reclamar_psicologa(uuid), public.cons_vincular_psicologa(uuid, text), public.tiene_espacio(), public.mi_espacio(), public.fam_sesion(uuid, text, text),
  public.fam_tarea(uuid, text, text, text), public.fam_comprobante(uuid, text), public.fam_observacion(uuid, text), public.fam_politica(uuid) to authenticated;

-- ---------- comprobantes de pago (archivo privado) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
drop policy if exists cons_comp_insert on storage.objects;
create policy cons_comp_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.cons_pacientes p where p.familia_id = (select auth.uid()) and p.portal_activo));
drop policy if exists cons_comp_select on storage.objects;
create policy cons_comp_select on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin())));
