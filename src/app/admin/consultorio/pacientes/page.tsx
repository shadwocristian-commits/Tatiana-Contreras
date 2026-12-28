import { createClient } from "@/lib/supabase/server";
import ConsPacientes, { type PacRow } from "@/components/ConsPacientes";
import ConsSinTablas from "@/components/ConsSinTablas";
import type { Paciente } from "@/lib/consultorio";

export const dynamic = "force-dynamic";

export default async function Pacientes() {
  const sb = await createClient();
  const [pac, res, ps] = await Promise.all([
    sb.from("cons_pacientes").select("*").order("nombre"),
    sb.rpc("cons_resumen_pacientes"),
    sb.from("cons_psicologas").select("id,nombre").order("created_at"),
  ]);
  if (pac.error) return <ConsSinTablas />;
  const resumen = new Map<string, { realizadas: number; proxima: string | null }>();
  if (!res.error) {
    for (const r of (res.data ?? []) as { paciente_id: string; realizadas: number | string; proxima: string | null }[]) resumen.set(r.paciente_id, { realizadas: Number(r.realizadas), proxima: r.proxima });
  } else {
    // Respaldo mientras no se aplique la migracion 20261230 (limite de 1000 filas)
    const { data: ses } = await sb.from("cons_sesiones").select("paciente_id,inicio,estado");
    const now = Date.now();
    for (const s of ses ?? []) {
      const r = resumen.get(s.paciente_id) ?? { realizadas: 0, proxima: null };
      if (s.estado === "realizada") r.realizadas++;
      if ((s.estado === "programada" || s.estado === "confirmada") && Date.parse(s.inicio) >= now && (!r.proxima || s.inicio < r.proxima)) r.proxima = s.inicio;
      resumen.set(s.paciente_id, r);
    }
  }
  const rows: PacRow[] = ((pac.data ?? []) as Paciente[]).map((p) => ({ ...p, realizadas: resumen.get(p.id)?.realizadas ?? 0, proxima: resumen.get(p.id)?.proxima ?? null }));
  return <ConsPacientes rows={rows} psicologas={ps.data ?? []} />;
}
