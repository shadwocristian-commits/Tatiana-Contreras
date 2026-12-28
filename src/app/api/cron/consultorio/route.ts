import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { procesarAvisos } from "@/lib/avisos";
import { limpiarTrabajos } from "@/lib/limpieza";

function igual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const dynamic = "force-dynamic";

/** Lo llama Vercel una vez al día (09:00 hora de Lima). Necesita CRON_SECRET, SUPABASE_SERVICE_ROLE_KEY, MAIL_USER y MAIL_PASS. */
export async function GET(req: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || !igual(req.headers.get("authorization") ?? "", `Bearer ${secreto}`)) return new Response("No autorizado", { status: 401 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return Response.json({ ok: false, error: "Falta SUPABASE_SERVICE_ROLE_KEY" }, { status: 500 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
  try { const limpieza = await limpiarTrabajos(sb).catch(() => ({ borrados: 0 })); return Response.json({ ok: true, ...(await procesarAvisos(sb)), limpieza }); }
  catch (e) { return Response.json({ ok: false, error: e instanceof Error ? e.message : "Error" }, { status: 500 }); }
}
