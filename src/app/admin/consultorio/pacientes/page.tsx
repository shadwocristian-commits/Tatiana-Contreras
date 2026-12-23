import { createClient } from "@/lib/supabase/server";
import ConsPacientes, { type PacRow } from "@/components/ConsPacientes";
import ConsSinTablas from "@/components/ConsSinTablas";
import type { Paciente } from "@/lib/consultorio";

export const dynamic = "force-dynamic";

export default async function Pacientes() {
  const sb = await createClient();
  const [pac, ses, ps] = await Promise.all([
    sb.from("cons_pacientes").select("*").order("nombre"),
    sb.from("cons_sesiones").select("paciente_id,inicio,estado"),
    sb.from("cons_psicologas").select("id,nombre").order("created_at"),
  ]);
  if (pac.error) return <ConsSinTablas />;
  const now = Date.now();
  const rows: PacRow[] = ((pac.data ?? []) as Paciente[]).map((p) => {
    const mias = (ses.data ?? []).filter((s) => s.paciente_id === p.id);
    const prox = mias.filter((s) => (s.estado === "programada" || s.estado === "confirmada") && Date.parse(s.inicio) >= now).map((s) => s.inicio).sort()[0] ?? null;
    return { ...p, realizadas: mias.filter((s) => s.estado === "realizada").length, proxima: prox };
  });
  return <ConsPacientes rows={rows} psicologas={ps.data ?? []} />;
}
