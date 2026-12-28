import type { SupabaseClient } from "@supabase/supabase-js";

export const DIAS_CONSERVAR = 90;

/** Borra los archivos de tareas revisadas hace más de 90 días (carpeta y registro). Devuelve cuántos borró. */
export async function limpiarTrabajos(sb: SupabaseClient): Promise<{ borrados: number }> {
  const corte = new Date(Date.now() - DIAS_CONSERVAR * 86400000).toISOString();
  const { data: ts, error: e1 } = await sb.from("cons_tareas").select("id").lt("revisada_at", corte).limit(500);
  if (e1 || !ts?.length) return { borrados: 0 };
  const { data: as, error: e2 } = await sb.from("cons_archivos").select("id,path").in("tarea_id", ts.map((t) => t.id)).limit(500);
  if (e2 || !as?.length) return { borrados: 0 };
  const { error: e3 } = await sb.storage.from("trabajos").remove(as.map((a) => a.path));
  if (e3) return { borrados: 0 };
  const { error: e4 } = await sb.from("cons_archivos").delete().in("id", as.map((a) => a.id));
  return { borrados: e4 ? 0 : as.length };
}
