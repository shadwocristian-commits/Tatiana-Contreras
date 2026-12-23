import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ConsFicha from "@/components/ConsFicha";
import ConsSinTablas from "@/components/ConsSinTablas";
import { Icon } from "@/components/Icons";
import type { Meta, Nota, Obs, Pago, Paciente, Sesion, Tarea } from "@/lib/consultorio";

export const dynamic = "force-dynamic";

export default async function Ficha({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; s?: string }> }) {
  const { id } = await params;
  const { t, s } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sb = await createClient();
  const [pac, ses, notas, metas, tareas, pagos, obs, prods] = await Promise.all([
    sb.from("cons_pacientes").select("*").eq("id", id).maybeSingle(),
    sb.from("cons_sesiones").select("id,paciente_id,psicologa_id,inicio,fin,sala,estado").eq("paciente_id", id).order("inicio", { ascending: false }),
    sb.from("cons_notas").select("*").eq("paciente_id", id).order("created_at", { ascending: false }),
    sb.from("cons_metas").select("*").eq("paciente_id", id).order("created_at"),
    sb.from("cons_tareas").select("*").eq("paciente_id", id).order("created_at", { ascending: false }),
    sb.from("cons_pagos").select("*").eq("paciente_id", id).order("vence", { ascending: false }),
    sb.from("cons_observaciones").select("*").eq("paciente_id", id).order("created_at", { ascending: false }).limit(10),
    sb.from("products").select("id,title").eq("is_published", true).order("title"),
  ]);
  if (pac.error) return <ConsSinTablas />;
  if (!pac.data) notFound();
  return (
    <>
      <Link href="/admin/consultorio/pacientes" className="cn-back"><Icon n="arrow_back" size={20} />Pacientes</Link>
      <ConsFicha p={pac.data as Paciente} sesiones={(ses.data ?? []) as unknown as Sesion[]} notas={(notas.data ?? []) as Nota[]} metas={(metas.data ?? []) as Meta[]}
        tareas={(tareas.data ?? []) as Tarea[]} pagos={(pagos.data ?? []) as Pago[]} obs={(obs.data ?? []) as Obs[]} productos={prods.data ?? []}
        tab={t === "notas" || t === "metas" || t === "tareas" || t === "pagos" || t === "familia" || t === "proceso" ? t : "resumen"} sesionId={s ?? ""} />
    </>
  );
}
