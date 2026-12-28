"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { OBS_LABEL, fechaCorta, lima, type Obs, type Paciente } from "@/lib/consultorio";

export default function ConsFamilia({ p, obs }: { p: Paciente; obs: Obs[] }) {
  const router = useRouter();
  const [correo, setCorreo] = useState(p.email_familia ?? ""); const [cuenta, setCuenta] = useState(""); const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [bien, setBien] = useState("");
  const sb = () => createClient();
  async function guardarCorreo(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setBien(""); setBusy(true);
    const { error } = await sb().from("cons_pacientes").update({ email_familia: correo.trim() || null }).eq("id", p.id);
    setBusy(false);
    if (error) return setMsg("Revisa el correo."); setBien("Correo guardado."); router.refresh();
  }
  async function vincular(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setBien(""); setBusy(true);
    const { error } = await sb().rpc("cons_vincular", { p_paciente: p.id, p_email: cuenta });
    setBusy(false);
    if (error) return setMsg(error.message.length < 140 ? error.message : "No se pudo activar.");
    setBien("Mi espacio activado."); setCuenta(""); setOk(false); router.refresh();
  }
  async function apagar() {
    setBusy(true); setMsg(""); setBien("");
    const { error } = await sb().rpc("cons_desvincular", { p_paciente: p.id });
    setBusy(false);
    if (error) return setMsg("No se pudo desactivar."); setBien("Mi espacio desactivado."); router.refresh();
  }
  const aviso = <>{msg && <div className="adm-msg err" role="alert">{msg}</div>}{bien && <div className="adm-msg ok" role="status">{bien}</div>}</>;
  return (
    <div className="cn-2">
      <div className="adm-c cn-card cn-form">
        <h2>Mi espacio de la familia</h2>
        <span className={`adm-st ${p.portal_activo ? "ok" : ""}`} style={{ justifySelf: "start" }}>{p.portal_activo ? "Activo" : "Apagado"}</span>
        {p.portal_activo ? (
          <>
            <p className="cn-m" style={{ margin: 0 }}>Activado el {p.portal_consent_at ? fechaCorta(lima(p.portal_consent_at).f) : ""}. La familia ve sus sesiones, tareas, pagos y los resúmenes que marcaste como publicables. Nunca ve tus notas privadas. La primera vez que entra, la familia lee y acepta el consentimiento digital; hasta entonces no ve nada de su hijo o hija.</p>
            <button type="button" className="btn" disabled={busy} onClick={apagar} style={{ justifySelf: "start" }}>Desactivar Mi espacio</button>
          </>
        ) : (
          <form onSubmit={vincular} className="cn-form">
            <p className="cn-m" style={{ margin: 0 }}>Solo entran las familias que tú actives. Primero la familia crea su cuenta en la web, luego tú la vinculas aquí con el mismo correo.</p>
            <label>Correo de la cuenta de la familia<input className="adm-in" type="email" value={cuenta} onChange={(e) => setCuenta(e.target.value)} required maxLength={160} /></label>
            <label className="cn-chk"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />La madre, padre o apoderado autorizó el uso de Mi espacio y el tratamiento de los datos de salud de su hijo o hija (Ley 29733).</label>
            <button className="btn btn-ok" disabled={busy || !ok} style={{ justifySelf: "start" }}>Activar Mi espacio</button>
          </form>
        )}
        {aviso}
      </div>
      <div className="adm-c cn-card">
        <form onSubmit={guardarCorreo} className="cn-form">
          <h2>Correo para avisos</h2>
          <p className="cn-m" style={{ margin: 0 }}>A este correo llegan el recordatorio del día anterior, los avisos de pago y el mensaje de cierre.</p>
          <input className="adm-in" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} maxLength={160} placeholder="correo@ejemplo.com" aria-label="Correo para avisos" />
          <button className="btn" disabled={busy} style={{ justifySelf: "start" }}>Guardar correo</button>
        </form>
        <h2 style={{ marginTop: 10 }}>Lo que observa la familia</h2>
        <div className="cn-pl">
          {obs.slice(0, 5).map((o) => <div key={o.id}><span>{fechaCorta(lima(o.created_at).f)}<small>Esta semana notaron {OBS_LABEL[o.valor] ?? o.valor}</small></span></div>)}
          {!obs.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay respuestas.</p>}
        </div>
      </div>
    </div>
  );
}
