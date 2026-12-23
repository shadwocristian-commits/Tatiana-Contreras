import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Icon } from "@/components/Icons";
import ConsSinTablas from "@/components/ConsSinTablas";
import ConsEspera from "@/components/ConsEspera";
import { addDias, ESTADO_LABEL, fechaLarga, hoyLima, isoLima, lima, recordatorio, waLink, type Espera, type Sesion } from "@/lib/consultorio";

export const dynamic = "force-dynamic";
const SEL = "id,paciente_id,psicologa_id,inicio,fin,sala,estado,paciente:cons_pacientes(id,nombre,telefono,apoderado)";

export default async function Hoy() {
  const sb = await createClient();
  const hoy = hoyLima(), man = addDias(hoy, 1);
  const [dia, pas, espera, act] = await Promise.all([
    sb.from("cons_sesiones").select(SEL).gte("inicio", isoLima(hoy, "00:00")).lt("inicio", isoLima(addDias(hoy, 2), "00:00")).neq("estado", "cancelada").neq("estado", "reprogramada").order("inicio"),
    sb.from("cons_sesiones").select(SEL).eq("estado", "realizada").gte("inicio", isoLima(addDias(hoy, -30), "00:00")).lt("inicio", isoLima(addDias(hoy, 1), "00:00")).order("inicio", { ascending: false }),
    sb.from("cons_espera").select("*").order("created_at"),
    sb.from("cons_pacientes").select("id", { count: "exact", head: true }).eq("estado", "activo"),
  ]);
  if (dia.error) return <ConsSinTablas />;
  const ses = (dia.data ?? []) as unknown as Sesion[];
  const realizadas = (pas.data ?? []) as unknown as Sesion[];
  const { data: notas } = realizadas.length ? await sb.from("cons_notas").select("sesion_id").in("sesion_id", realizadas.map((s) => s.id)) : { data: [] as { sesion_id: string }[] };
  const conNota = new Set((notas ?? []).map((n) => n.sesion_id));
  const sinNota = realizadas.filter((s) => !conNota.has(s.id));
  const deHoy = ses.filter((s) => lima(s.inicio).f === hoy);
  const sinConfirmar = ses.filter((s) => lima(s.inicio).f === man && s.estado === "programada");
  const pend = sinNota.length + sinConfirmar.length;
  return (
    <>
      <div className="adm-k">
        <div className="adm-c"><small>Sesiones hoy</small><span className="v">{deHoy.length}</span></div>
        <div className="adm-c"><small>Pendientes</small><span className="v">{pend}</span></div>
        <div className="adm-c"><small>Pacientes activos</small><span className="v">{act.count ?? 0}</span></div>
        <div className="adm-c"><small>En lista de espera</small><span className="v">{(espera.data ?? []).length}</span></div>
      </div>
      <div className="cn-2">
        <div className="adm-c cn-card">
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
        <div className="adm-c cn-card">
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
            {!pend && <p className="cn-m" style={{ margin: 0 }}>Todo al día.</p>}
          </div>
        </div>
      </div>
      <ConsEspera rows={(espera.data ?? []) as Espera[]} />
    </>
  );
}
