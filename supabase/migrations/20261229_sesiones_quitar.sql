-- Quitar sesiones: solo se puede borrar una sesion cancelada.
-- Las realizadas, programadas y demas quedan protegidas aunque alguien llame a la API directamente.
-- El borrado en cascada (al eliminar un paciente completo) sigue funcionando.
create or replace function private.cons_sesion_solo_cancelada() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return old; end if;
  if old.estado <> 'cancelada' then
    raise exception 'Solo se pueden quitar sesiones canceladas' using errcode = '42501';
  end if;
  return old;
end $$;
revoke all on function private.cons_sesion_solo_cancelada() from public, anon, authenticated;

drop trigger if exists cons_sesiones_solo_cancelada on public.cons_sesiones;
create trigger cons_sesiones_solo_cancelada before delete on public.cons_sesiones
  for each row execute function private.cons_sesion_solo_cancelada();
