import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/components/Icons";
import ConsSinTablas from "@/components/ConsSinTablas";
import ConsEspera from "@/components/ConsEspera";
import ConsAvisos from "@/components/ConsAvisos";
import { chipPago } from "@/components/ConsPagos";
import { addDias, ESTADO_LABEL, fechaLarga, hoyLima, isoLima, lima, recordatorio, soles, waLink, type Espera, type Pago, type Sesion } from "@/lib/consultorio";
import { correoListo } from "@/lib/correo";

export const dynamic = "force-dynamic";
const SEL = "id,paciente_id,psicologa_id,inicio,fin,sala,estado,cambio_pedido,paciente:cons_pacientes(id,nombre,telefono,apoderado)";

export default async function Hoy() {
  try {
    return await Contenido();
  } catch (e) {
    const msg = e instanceof Error ? `${e.name}: ${e.message}\n${(e.stack ?? "").split("\n").slice(1, 4).join("\n")}` : String(e);
    console.error("Consultorio Hoy:", e);
    return <div className="adm-c" role="alert"><h2 style={{ margin: 0 }}>No se pudo cargar Hoy</h2><pre style={{ whiteSpace: "pre-wrap", fontSize: 13, margin: 0 }}>{msg}</pre></div>;
  }
}

async function Contenido() {
  const sb = await createClient();
  const hoy = hoyLima(), man = addDias(hoy, 1);
  const [dia, pas, espera, act, pagosQ, tareasQ, cambiosQ] = await Promise.all([
    sb.from("cons_sesiones").select(SEL).gte("inicio", isoLima(hoy, "00:00")).lt("inicio", isoLima(addDias(hoy, 2), "00:00")).neq("estado", "cancelada").neq("estado", "reprogramada").order("inicio"),
    sb.from("cons_sesiones").select(SEL).eq("estado", "realizada").gte("inicio", isoLima(addDias(hoy, -30), "00:00")).lt("inicio", isoLima(addDias(hoy, 1), "00:00")).order("inicio", { ascending: false }),
    sb.from("cons_espera").select("*").order("created_at"),
    sb.from("cons_pacientes").select("id", { count: "exact", head: true }).eq("estado", "activo"),
    sb.from("cons_pagos").select("*,paciente:cons_pacientes(nombre)").neq("estado", "pagado").order("vence"),
    sb.from("cons_tareas").select("id,titulo,paciente_id,paciente:cons_pacientes(nombre)").not("respuesta", "is", null).eq("revisada", false),
    sb.from("cons_sesiones").select(SEL + ",cambio_motivo").eq("cambio_pedido", true).in("estado", ["programada", "confirmada"]).gte("inicio", new Date().toISOString()).order("inicio"),
  ]);
  if (dia.error) return <ConsSinTablas />;
  const ses = (dia.data ?? []) as unknown as Sesion[];
  const realizadas = (pas.data ?? []) as unknown as Sesion[];
  const { data: notas } = realizadas.length ? await sb.from("cons_notas").select("sesion_id").in("sesion_id", realizadas.map((s) => s.id)) : { data: [] as { sesion_id: string }[] };
  const conNota = new Set((notas ?? []).map((n) => n.sesion_id));
  const sinNota = realizadas.filter((s) => !conNota.has(s.id));
  const deHoy = ses.filter((s) => lima(s.inicio).f === hoy);
  const sinConfirmar = ses.filter((s) => lima(s.inicio).f === man && s.estado === "programada");
  const pagos = (pagosQ.data ?? []) as unknown as (Pago & { paciente: { nombre: string } | null })[];
  const porConfirmar = pagos.filter((g) => g.estado === "comprobante");
  const porVencer = pagos.filter((g) => g.estado === "pendiente" && chipPago(g).c !== "ok");
  const tareas = (tareasQ.data ?? []) as unknown as { id: string; titulo: string; paciente_id: string; paciente: { nombre: string } | null }[];
  const cambios = (cambiosQ.data ?? []) as unknown as (Sesion & { cambio_motivo: string | null })[];
  const porCobrar = pagos.reduce((a, g) => a + Number(g.monto), 0);
  const pend = sinNota.length + sinConfirmar.length + porConfirmar.length + porVencer.length + tareas.length + cambios.length;
  return (
    <>
      <div className="adm-k" data-tour="kpis">
        <div className="adm-c"><small>Sesiones hoy</small><span className="v">{deHoy.length}</span></div>
        <div className="adm-c"><small>Pendientes</small><span className="v">{pend}</span></div>
        <div className="adm-c"><small>Pacientes activos</small><span className="v">{act.count ?? 0}</span></div>
        <div className="adm-c"><small>Por cobrar</small><span className="v">{soles(porCobrar)}</span></div>
      </div>
      <div className="cn-2">
        <div className="adm-c cn-card" data-tour="agenda">
          <h2>Tu día · {fechaLarga(hoy)}</h2>
          <div className="cn-pl">
            {deHoy.map((s) => (
              <div key={s.id}>
                <span><b>{lima(s.inicio).t}</b> {s.paciente?.nombre}<small>{s.sala}</small></span>
                <span className={`adm-st cn-e-${s.estado}`}>{ESTADO_LABEL[s.estado]}</span>
              </div>
            ))}
            {!deHoy.length && <p className="cn-m" style={{ margin: 0 }}>Sin sesiones hoy.</p>}
          </div>
          <Link className="btn" href="/admin/consultorio/agenda" style={{ justifySelf: "start" }}><Icon n="calendar_month" size={20} />Abrir la agenda</Link>
        </div>
        <div className="adm-c cn-card" data-tour="pendientes">
          <h2>Pendientes</h2>
          <div className="cn-pl">
            {sinNota.map((s) => (
              <div key={s.id}>
                <span><Icon n="edit_note" size={20} /> Falta la nota de {s.paciente?.nombre}<small>{fechaLarga(lima(s.inicio).f)}</small></span>
                <Link className="btn cn-sm" href={`/admin/consultorio/pacientes/${s.paciente_id}?t=notas&s=${s.id}`}>Completar</Link>
              </div>
            ))}
            {sinConfirmar.map((s) => (
              <div key={s.id}>
                <span><Icon n="schedule" size={20} /> {s.paciente?.nombre} aún no confirma mañana {lima(s.inicio).t}</span>
                <a className="btn cn-sm" href={waLink(s.paciente?.telefono, recordatorio(s.paciente?.nombre ?? "", s.inicio))} target="_blank" rel="noopener noreferrer">Recordar</a>
              </div>
            ))}
            {cambios.map((s) => (
              <div key={s.id}>
                <span><Icon n="notifications_active" size={20} /> {s.paciente?.nombre} pide cambiar su sesión<small>{fechaLarga(lima(s.inicio).f)} {lima(s.inicio).t}{s.cambio_motivo ? ` · ${s.cambio_motivo}` : ""}</small></span>
                <Link className="btn cn-sm" href="/admin/consultorio/agenda">Ver</Link>
              </div>
            ))}
            {porConfirmar.map((g) => (
              <div key={g.id}>
                <span><Icon n="receipt_long" size={20} /> Comprobante de {g.paciente?.nombre} por confirmar<small>{g.concepto} · {soles(g.monto)}</small></span>
                <Link className="btn cn-sm" href={`/admin/consultorio/pacientes/${g.paciente_id}?t=pagos`}>Confirmar</Link>
              </div>
            ))}
            {porVencer.map((g) => (
              <div key={g.id}>
                <span><Icon n="payments" size={20} /> Pago de {g.paciente?.nombre}: {chipPago(g).t.toLowerCase()}<small>{g.concepto} · {soles(g.monto)}</small></span>
                <Link className="btn cn-sm" href={`/admin/consultorio/pacientes/${g.paciente_id}?t=pagos`}>Ver</Link>
              </div>
            ))}
            {tareas.map((t) => (
              <div key={t.id}>
                <span><Icon n="checklist" size={20} /> {t.paciente?.nombre} respondió una tarea<small>{t.titulo}</small></span>
                <Link className="btn cn-sm" href={`/admin/consultorio/pacientes/${t.paciente_id}?t=tareas`}>Revisar</Link>
              </div>
            ))}
            {!pend && <p className="cn-m" style={{ margin: 0 }}>Todo al día.</p>}
          </div>
        </div>
      </div>
      <div data-tour="avisos"><ConsAvisos listo={correoListo()} /></div>
      <ConsEspera rows={(espera.data ?? []) as Espera[]} />
    </>
  );
}
