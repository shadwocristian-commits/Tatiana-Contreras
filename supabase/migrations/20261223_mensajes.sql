-- Mensajes del formulario de la web (dudas, sugerencias). Se leen en /admin/mensajes.
create table if not exists public.mensajes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  email text not null check (char_length(email) between 5 and 160 and email like '%@%.%'),
  tema text not null check (tema in ('duda_material','sugerencia','otro')),
  material text check (material is null or char_length(material) <= 200),
  mensaje text not null check (char_length(mensaje) between 10 and 2000),
  estado text not null default 'pendiente' check (estado in ('pendiente','atendido')),
  atendido_at timestamptz
);
create index if not exists mensajes_estado_idx on public.mensajes (estado, created_at desc);
alter table public.mensajes enable row level security;

drop policy if exists mensajes_insert on public.mensajes;
create policy mensajes_insert on public.mensajes as permissive for insert to anon, authenticated
  with check (estado = 'pendiente' and atendido_at is null);
drop policy if exists mensajes_admin_read on public.mensajes;
create policy mensajes_admin_read on public.mensajes as permissive for select to authenticated using (private.is_admin());
drop policy if exists mensajes_admin_upd on public.mensajes;
create policy mensajes_admin_upd on public.mensajes as permissive for update to authenticated using (private.is_admin()) with check (private.is_admin());

grant insert on public.mensajes to anon, authenticated;
grant select, update on public.mensajes to authenticated;
