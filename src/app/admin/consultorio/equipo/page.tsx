import { createClient, getUser } from "@/lib/supabase/server";
import ConsEquipo from "@/components/ConsEquipo";
import ConsSinTablas from "@/components/ConsSinTablas";
import { correoListo } from "@/lib/correo";

export const dynamic = "force-dynamic";

export default async function Equipo() {
  const sb = await createClient();
  const u = await getUser();
  const { data, error } = await sb.from("cons_psicologas").select("id,nombre,profile_id").order("created_at");
  if (error) return <ConsSinTablas />;
  return <ConsEquipo psicologas={data ?? []} yo={u?.id ?? ""} correoOk={correoListo()} hayServicio={!!(process.env.CRON_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY)} />;
}
