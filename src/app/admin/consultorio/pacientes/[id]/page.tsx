import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ConsFicha from "@/components/ConsFicha";
import ConsSinTablas from "@/components/ConsSinTablas";
import { Icon } from "@/components/Icons";
import type { Meta, Nota, Paciente, Sesion } from "@/lib/consultorio";

export const dynamic = "force-dynamic";

export default async function Ficha({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; s?: string }> }) {
  const { id } = await params;
  const { t, s } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sb = await createClient();
  const [pac, ses, notas, metas] = await Promise.all([
    sb.from("cons_pacientes").select("*").eq("id", id).maybeSingle(),
    sb.from("cons_sesiones").select("id,paciente_id,psicologa_id,inicio,fin,sala,estado").eq("paciente_id", id).order("inicio", { ascending: false }),
    sb.from("cons_notas").select("*").eq("paciente_id", id).order("created_at", { ascending: false }),
    sb.from("cons_metas").select("*").eq("paciente_id", id).order("created_at"),
  ]);
  if (pac.error) return <ConsSinTablas />;
  if (!pac.data) notFound();
  return (
    <>
      <Link href="/admin/consultorio/pacientes" className="cn-back"><Icon n="arrow_back" size={20} />Pacientes</Link>
      <ConsFicha p={pac.data as Paciente} sesiones={(ses.data ?? []) as unknown as Sesion[]} notas={(notas.data ?? []) as Nota[]} metas={(metas.data ?? []) as Meta[]}
        tab={t === "notas" || t === "metas" || t === "proceso" ? t : "resumen"} sesionId={s ?? ""} />
    </>
  );
}
