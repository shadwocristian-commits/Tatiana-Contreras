"use client";
import { useState } from "react";
import { Icon } from "./Icons";
import { enviarRecordatorios } from "@/app/admin/consultorio/actions";

export default function ConsAvisos({ listo }: { listo: boolean }) {
  const [busy, setBusy] = useState(false); const [r, setR] = useState<{ ok: boolean; msg: string } | null>(null);
  return (
    <div className="adm-c cn-card">
      <h2>Avisos por correo</h2>
      <p className="cn-m" style={{ margin: 0 }}>Recordatorio de la sesión de mañana y aviso de pagos por vencer, una sola vez por familia. {listo ? "Los envía solo cada día a las 9:00 si está activado el envío diario." : "Falta configurar el correo: mira los pasos en la pestaña Equipo."}</p>
      <button className="btn btn-ok" style={{ justifySelf: "start" }} disabled={busy || !listo} onClick={async () => { setBusy(true); setR(await enviarRecordatorios()); setBusy(false); }}><Icon n="forward_to_inbox" size={20} />{busy ? "Enviando…" : "Enviar avisos ahora"}</button>
      {r && <div className={`adm-msg ${r.ok ? "ok" : "err"}`} role="status">{r.msg}</div>}
    </div>
  );
}
