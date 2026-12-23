-- Seguridad: limite de envios en formularios publicos y registro de cambios en Consultorio.
-- Se puede ejecutar mas de una vez sin problema.

-- 1) Limite de mensajes y reclamos (evita que un robot llene la base)
create or replace function private.limitar_mensajes() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.mensajes where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Demasiados mensajes seguidos. Intenta más tarde.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.mensajes where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Muchos envíos en este momento. Intenta en unos minutos.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists mensajes_limite on public.mensajes;
create trigger mensajes_limite before insert on public.mensajes for each row execute function private.limitar_mensajes();

create or replace function private.limitar_reclamos() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reclamos where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Demasiados envíos seguidos. Intenta más tarde.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.reclamos where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Muchos envíos en este momento. Intenta en unos minutos.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists reclamos_limite on public.reclamos;
create trigger reclamos_limite before insert on public.reclamos for each row execute function private.limitar_reclamos();

-- 2) Contraseñas temporales de administracion: mismo minimo que la web (10)
create or replace function public.admin_set_temp_password(target uuid, new_password text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'forbidden'; end if;
  if target = auth.uid() then raise exception 'Cambia tu propia contraseña desde tu perfil'; end if;
  if length(coalesce(new_password,'')) < 10 or new_password !~ '[A-Za-z]' or new_password !~ '[0-9]' then
    raise exception 'La contraseña temporal debe tener al menos 10 caracteres, con letras y números';
  end if;
  update auth.users set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf')), updated_at = now() where id = target;
  if not found then raise exception 'Cuenta no encontrada'; end if;
  delete from auth.sessions where user_id = target;
  insert into public.admin_log(admin_id, action, target) values (auth.uid(), 'clave_temporal', target);
end $$;

-- 3) Registro de cambios en Consultorio (quien cambio que y cuando; sin guardar el contenido clinico)
create table if not exists public.cons_auditoria (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid,
  tabla text not null,
  accion text not null,
  registro_id text,
  paciente_id text
);
create index if not exists cons_auditoria_at_idx on public.cons_auditoria (at desc);
alter table public.cons_auditoria enable row level security;
drop policy if exists cons_auditoria_admin on public.cons_auditoria;
create policy cons_auditoria_admin on public.cons_auditoria for select to authenticated using ((select private.is_admin()));
revoke all on public.cons_auditoria from anon, authenticated;
grant select on public.cons_auditoria to authenticated;

create or replace function private.cons_auditar() returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.cons_auditoria (user_id, tabla, accion, registro_id, paciente_id)
  values ((select auth.uid()), tg_table_name, tg_op, r->>'id', coalesce(r->>'paciente_id', case when tg_table_name = 'cons_pacientes' then r->>'id' end));
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['cons_pacientes','cons_sesiones','cons_notas','cons_metas','cons_tareas','cons_pagos'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_aud', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.cons_auditar()', t || '_aud', t);
  end loop;
end $$;
