-- Consultorio (fase 1): pacientes, agenda, notas, metas, lista de espera y bloqueos.
-- Solo el equipo admin puede leer y escribir (RLS con private.is_admin()).
-- Ejecutar completo en Supabase > SQL Editor del proyecto NUEVO.

create extension if not exists btree_gist with schema extensions;

create table if not exists public.cons_psicologas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  activa boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.cons_psicologas (nombre)
select 'Tatiana Contreras' where not exists (select 1 from public.cons_psicologas);

create table if not exists public.cons_pacientes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  psicologa_id uuid not null references public.cons_psicologas(id),
  nombre text not null check (char_length(nombre) between 2 and 120),
  edad int check (edad is null or edad between 0 and 120),
  apoderado text check (apoderado is null or char_length(apoderado) <= 120),
  telefono text check (telefono is null or char_length(telefono) <= 30),
  familia_id uuid references public.profiles(id) on delete set null,
  paquete_total int check (paquete_total is null or paquete_total between 1 and 200),
  politica_aceptada boolean not null default false,
  estado text not null default 'activo' check (estado in ('activo','pausa','alta')),
  cierre_mensaje text check (cierre_mensaje is null or char_length(cierre_mensaje) <= 2000),
  cerrado_at timestamptz
);
create index if not exists cons_pacientes_ps_idx on public.cons_pacientes (psicologa_id, estado);

create table if not exists public.cons_sesiones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  paciente_id uuid not null references public.cons_pacientes(id) on delete cascade,
  psicologa_id uuid not null references public.cons_psicologas(id),
  inicio timestamptz not null,
  fin timestamptz not null,
  sala text not null check (sala in ('Sala 1','Sala 2','Virtual')),
  estado text not null default 'programada'
    check (estado in ('programada','confirmada','realizada','falto','reprogramada','cancelada')),
  check (fin > inicio),
  constraint cons_sesiones_sala_libre exclude using gist (
    sala with =, tstzrange(inicio, fin) with &&
  ) where (estado in ('programada','confirmada','realizada') and sala <> 'Virtual'),
  constraint cons_sesiones_psicologa_libre exclude using gist (
    psicologa_id with =, tstzrange(inicio, fin) with &&
  ) where (estado in ('programada','confirmada','realizada'))
);
create index if not exists cons_sesiones_inicio_idx on public.cons_sesiones (inicio);
create index if not exists cons_sesiones_pac_idx on public.cons_sesiones (paciente_id, inicio desc);

create table if not exists public.cons_metas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  paciente_id uuid not null references public.cons_pacientes(id) on delete cascade,
  texto text not null check (char_length(texto) between 3 and 200),
  nivel int not null default 0 check (nivel between 0 and 3)
);
create index if not exists cons_metas_pac_idx on public.cons_metas (paciente_id);

create table if not exists public.cons_notas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  paciente_id uuid not null references public.cons_pacientes(id) on delete cascade,
  sesion_id uuid references public.cons_sesiones(id) on delete set null,
  meta_id uuid references public.cons_metas(id) on delete set null,
  privada text not null check (char_length(privada) between 1 and 6000),
  resumen_familia text check (resumen_familia is null or char_length(resumen_familia) <= 2000),
  publicada boolean not null default false
);
create index if not exists cons_notas_pac_idx on public.cons_notas (paciente_id, created_at desc);

create table if not exists public.cons_espera (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 2 and 120),
  edad int check (edad is null or edad between 0 and 120),
  preferencia text check (preferencia is null or char_length(preferencia) <= 120),
  telefono text check (telefono is null or char_length(telefono) <= 30)
);

create table if not exists public.cons_bloqueos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  fecha date not null,
  desde time,
  hasta time,
  motivo text not null check (char_length(motivo) between 2 and 80)
);

do $$
declare t text;
begin
  foreach t in array array['cons_psicologas','cons_pacientes','cons_sesiones','cons_metas','cons_notas','cons_espera','cons_bloqueos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin', t);
    execute format('create policy %I on public.%I as permissive for all to authenticated using (private.is_admin()) with check (private.is_admin())', t || '_admin', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
