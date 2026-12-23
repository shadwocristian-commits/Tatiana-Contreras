import { createClient } from "@/lib/supabase/server";
import ConsAgenda from "@/components/ConsAgenda";
import ConsSinTablas from "@/components/ConsSinTablas";
import { addDias, hoyLima, isoLima, lunesDe, type Bloqueo, type Espera, type Sesion } from "@/lib/consultorio";

export const dynamic = "force-dynamic";

export default async function Agenda({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const hoy = hoyLima();
  const lunes = lunesDe(s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : hoy);
  const sb = await createClient();
  const [ses, blq, pac, ps, esp] = await Promise.all([
    sb.from("cons_sesiones").select("id,paciente_id,psicologa_id,inicio,fin,sala,estado,paciente:cons_pacientes(id,nombre,telefono,apoderado)").gte("inicio", isoLima(lunes, "00:00")).lt("inicio", isoLima(addDias(lunes, 7), "00:00")).order("inicio"),
    sb.from("cons_bloqueos").select("*").gte("fecha", lunes).lte("fecha", addDias(lunes, 6)).order("fecha"),
    sb.from("cons_pacientes").select("id,nombre,psicologa_id").eq("estado", "activo").order("nombre"),
    sb.from("cons_psicologas").select("id,nombre").order("created_at"),
    sb.from("cons_espera").select("*").order("created_at"),
  ]);
  if (ses.error) return <ConsSinTablas />;
  return (
    <ConsAgenda lunes={lunes} hoy={hoy} sesiones={(ses.data ?? []) as unknown as Sesion[]} bloqueos={(blq.data ?? []) as Bloqueo[]}
      pacientes={pac.data ?? []} psicologas={ps.data ?? []} espera={(esp.data ?? []) as Espera[]} />
  );
}
