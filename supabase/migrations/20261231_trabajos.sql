-- Trabajos de las tareas: la familia sube fotos, PDF o Word; la psicologa los revisa y devuelve archivos.
-- Archivos en una carpeta privada (bucket "trabajos"): solo la psicologa a cargo y la propia familia.
-- Se puede ejecutar mas de una vez sin problema. Ejecutar DESPUES de 20261230_ajustes_consultorio.sql.

-- ---------- columnas nuevas en tareas ----------
alter table public.cons_tareas
  add column if not exists comentario_psicologa text check (comentario_psicologa is null or char_length(comentario_psicologa) <= 1000),
  add column if not exists revisada_at timestamptz;

create or replace function private.cons_tarea_revisada() returns trigger language plpgsql as $$
begin
  new.revisada_at := case when new.revisada then coalesce(old.revisada_at, now()) else null end;
  return new;
end $$;
drop trigger if exists cons_tareas_revisada on public.cons_tareas;
create trigger cons_tareas_revisada before update of revisada on public.cons_tareas
  for each row execute function private.cons_tarea_revisada();

-- ---------- tabla de archivos ----------
create table if not exists public.cons_archivos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  paciente_id uuid not null references public.cons_pacientes(id) on delete cascade,
  tarea_id uuid not null references public.cons_tareas(id) on delete cascade,
  subido_por text not null check (subido_por in ('familia','psicologa')),
  user_id uuid not null,
  path text not null unique check (char_length(path) <= 300),
  nombre text not null check (char_length(nombre) between 1 and 120),
  tipo text not null check (tipo in ('image/jpeg','image/png','image/webp','application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  bytes integer not null check (bytes > 0 and bytes <= 10485760)
);
create index if not exists cons_archivos_tarea_idx on public.cons_archivos (tarea_id, created_at);

-- Cada archivo va en la carpeta de su paciente y su tarea, y cada tarea admite 5 archivos por lado
create or replace function private.cons_archivo_valido() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.cons_tareas t where t.id = new.tarea_id and t.paciente_id = new.paciente_id) then
    raise exception 'La tarea no corresponde al paciente' using errcode = '42501';
  end if;
  if split_part(new.path, '/', 1) <> new.paciente_id::text or split_part(new.path, '/', 2) <> new.tarea_id::text or split_part(new.path, '/', 4) <> '' then
    raise exception 'Ruta de archivo no valida' using errcode = '42501';
  end if;
  if (select count(*) from public.cons_archivos a where a.tarea_id = new.tarea_id and a.subido_por = new.subido_por) >= 5 then
    raise exception 'Cada tarea admite hasta 5 archivos' using errcode = '54000';
  end if;
  return new;
end $$;
revoke all on function private.cons_archivo_valido() from public, anon, authenticated;
drop trigger if exists cons_archivos_valido on public.cons_archivos;
create trigger cons_archivos_valido before insert on public.cons_archivos for each row execute function private.cons_archivo_valido();

alter table public.cons_archivos enable row level security;
drop policy if exists cons_archivos_p on public.cons_archivos;
create policy cons_archivos_p on public.cons_archivos as permissive for all to authenticated
  using (private.cons_ve_clinico(paciente_id))
  with check (private.cons_ve_clinico(paciente_id) and subido_por = 'psicologa' and user_id = (select auth.uid()));
revoke all on public.cons_archivos from anon, authenticated;
grant select, insert, delete on public.cons_archivos to authenticated;

drop trigger if exists cons_archivos_aud on public.cons_archivos;
create trigger cons_archivos_aud after insert or update or delete on public.cons_archivos for each row execute function private.cons_auditar();

-- ---------- carpeta privada ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trabajos', 'trabajos', false, 10485760,
  array['image/jpeg','image/png','image/webp','application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

create or replace function private.uuid_o_null(t text) returns uuid language sql immutable set search_path = '' as $$
  select case when t ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then t::uuid end
$$;

-- Quien puede subir a una ruta paciente/tarea/archivo
create or replace function private.cons_trab_subida_ok(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare f text[] := storage.foldername(p_name); pid uuid; tid uuid; rev boolean;
begin
  if array_length(f, 1) is distinct from 2 then return false; end if;
  pid := private.uuid_o_null(f[1]); tid := private.uuid_o_null(f[2]);
  if pid is null or tid is null then return false; end if;
  select t.revisada into rev from public.cons_tareas t where t.id = tid and t.paciente_id = pid;
  if rev is null then return false; end if;
  if (select count(*) from storage.objects o where o.bucket_id = 'trabajos' and o.name like f[1] || '/' || f[2] || '/%') >= 12 then return false; end if;
  return private.cons_ve_clinico(pid) or (private.cons_mi_paciente(pid) and not rev);
end $$;
revoke all on function private.cons_trab_subida_ok(text) from public, anon;
grant execute on function private.cons_trab_subida_ok(text) to authenticated;

-- Quien puede ver una ruta
create or replace function private.cons_trab_ver_ok(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.cons_ve_clinico(private.uuid_o_null((storage.foldername(p_name))[1])), false)
      or coalesce(private.cons_mi_paciente(private.uuid_o_null((storage.foldername(p_name))[1])), false)
$$;
revoke all on function private.cons_trab_ver_ok(text) from public, anon;
grant execute on function private.cons_trab_ver_ok(text) to authenticated;

-- Quien puede borrar: la psicologa a cargo, o la familia solo lo que subio y mientras la tarea no este revisada
create or replace function private.cons_trab_borrar_ok(p_name text, p_owner text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare f text[] := storage.foldername(p_name); pid uuid := private.uuid_o_null((storage.foldername(p_name))[1]); tid uuid := private.uuid_o_null((storage.foldername(p_name))[2]);
begin
  if pid is null then return false; end if;
  if private.cons_ve_clinico(pid) then return true; end if;
  return tid is not null and p_owner = (select auth.uid())::text and private.cons_mi_paciente(pid)
    and not coalesce((select t.revisada from public.cons_tareas t where t.id = tid and t.paciente_id = pid), true);
end $$;
revoke all on function private.cons_trab_borrar_ok(text, text) from public, anon;
grant execute on function private.cons_trab_borrar_ok(text, text) to authenticated;

drop policy if exists cons_trab_insert on storage.objects;
create policy cons_trab_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'trabajos' and private.cons_trab_subida_ok(name));
drop policy if exists cons_trab_select on storage.objects;
create policy cons_trab_select on storage.objects for select to authenticated
  using (bucket_id = 'trabajos' and private.cons_trab_ver_ok(name));
drop policy if exists cons_trab_delete on storage.objects;
create policy cons_trab_delete on storage.objects for delete to authenticated
  using (bucket_id = 'trabajos' and private.cons_trab_borrar_ok(name, owner_id));

-- ---------- funciones de la familia ----------
create or replace function public.fam_subir_archivo(p_tarea uuid, p_path text, p_nombre text, p_tipo text, p_bytes integer) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid; rev boolean;
begin
  select paciente_id, revisada into pid, rev from public.cons_tareas where id = p_tarea;
  if pid is null or not private.cons_mi_paciente(pid) then raise exception 'Sin permiso'; end if;
  if rev then raise exception 'Esta tarea ya fue revisada por tu psicóloga.'; end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'trabajos' and o.name = p_path) then raise exception 'El archivo no se subió'; end if;
  insert into public.cons_archivos (paciente_id, tarea_id, subido_por, user_id, path, nombre, tipo, bytes)
  values (pid, p_tarea, 'familia', (select auth.uid()), p_path, left(btrim(coalesce(p_nombre, '')), 120), p_tipo, p_bytes);
end $$;

create or replace function public.fam_quitar_archivo(p_archivo uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare a public.cons_archivos; rev boolean; ruta text;
begin
  select * into a from public.cons_archivos where id = p_archivo;
  if a.id is null or a.subido_por <> 'familia' or a.user_id <> (select auth.uid()) or not private.cons_mi_paciente(a.paciente_id) then raise exception 'Sin permiso'; end if;
  select revisada into rev from public.cons_tareas where id = a.tarea_id;
  if rev then raise exception 'Esta tarea ya fue revisada por tu psicóloga.'; end if;
  delete from public.cons_archivos where id = p_archivo;
  return a.path;
end $$;

create or replace function public.fam_trabajos() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'archivos', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'tarea_id', a.tarea_id, 'subido_por', a.subido_por, 'nombre', a.nombre, 'tipo', a.tipo, 'bytes', a.bytes, 'path', a.path, 'fecha', a.created_at) order by a.created_at)
                          from public.cons_archivos a where private.cons_mi_paciente(a.paciente_id)), '[]'::jsonb),
    'comentarios', coalesce((select jsonb_agg(jsonb_build_object('tarea_id', t.id, 'texto', t.comentario_psicologa))
                             from public.cons_tareas t where t.comentario_psicologa is not null and t.revisada and private.cons_mi_paciente(t.paciente_id)), '[]'::jsonb))
$$;

revoke all on function public.fam_subir_archivo(uuid, text, text, text, integer), public.fam_quitar_archivo(uuid), public.fam_trabajos() from public, anon;
grant execute on function public.fam_subir_archivo(uuid, text, text, text, integer), public.fam_quitar_archivo(uuid), public.fam_trabajos() to authenticated;
