-- Ajustes del Consultorio: permisos mas estrictos y lista de pacientes sin limite de 1000 filas.
-- Se puede ejecutar mas de una vez sin problema.

-- 1) mi_espacio no debe poder llamarse sin iniciar sesion
revoke all on function public.mi_espacio() from public, anon;
grant execute on function public.mi_espacio() to authenticated;

-- 2) Comprobantes: la familia ve los suyos; el equipo solo los de pacientes que le corresponden
drop policy if exists cons_comp_select on storage.objects;
create policy cons_comp_select on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or ((select private.is_admin()) and exists (
      select 1 from public.cons_pacientes p
      where p.familia_id::text = (storage.foldername(name))[1] and private.cons_ve_paciente(p.id)))));

-- 3) Una sesion siempre pertenece a la psicologa a cargo del paciente
create or replace function private.cons_sesion_psicologa() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.psicologa_id is distinct from (select p.psicologa_id from public.cons_pacientes p where p.id = new.paciente_id) then
    raise exception 'La sesion debe ser de la psicologa a cargo del paciente' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function private.cons_sesion_psicologa() from public, anon, authenticated;
drop trigger if exists cons_sesiones_psicologa on public.cons_sesiones;
create trigger cons_sesiones_psicologa before insert or update of psicologa_id, paciente_id on public.cons_sesiones
  for each row execute function private.cons_sesion_psicologa();

-- 4) La familia no cambia su respuesta cuando la tarea ya fue revisada
create or replace function public.fam_tarea(p_tarea uuid, p_respuesta text, p_animo text, p_comentario text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid; rev boolean;
begin
  select paciente_id, revisada into pid, rev from public.cons_tareas where id = p_tarea;
  if pid is null or not private.cons_mi_paciente(pid) then raise exception 'Sin permiso'; end if;
  if rev then raise exception 'Esta tarea ya fue revisada por tu psicóloga.'; end if;
  if p_respuesta not in ('hecho','a_medias','no_pudimos') or (p_animo is not null and p_animo not in ('bien','regular','dificil')) then raise exception 'Respuesta no válida'; end if;
  update public.cons_tareas set respuesta = p_respuesta, animo = p_animo, comentario = left(nullif(trim(coalesce(p_comentario, '')), ''), 500), respondida_at = now(), revisada = false where id = p_tarea;
end $$;

-- 5) Resumen de cada paciente (sesiones realizadas y proxima sesion) sin traer todas las sesiones
create or replace function public.cons_resumen_pacientes()
returns table (paciente_id uuid, realizadas bigint, proxima timestamptz)
language sql stable security invoker set search_path = '' as $$
  select s.paciente_id,
         count(*) filter (where s.estado = 'realizada'),
         min(s.inicio) filter (where s.estado in ('programada','confirmada') and s.inicio >= now())
  from public.cons_sesiones s
  group by s.paciente_id
$$;
revoke all on function public.cons_resumen_pacientes() from public, anon;
grant execute on function public.cons_resumen_pacientes() to authenticated;
