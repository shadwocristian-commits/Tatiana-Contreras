"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import { CONTACTO } from "@/lib/contacto";

type Pend = { id: string; nombre: string };

export default function ConsentimientoFamilia({ pendientes }: { pendientes: Pend[] }) {
  const router = useRouter();
  const [autoriza, setAutoriza] = useState(false);
  const [apoderado, setApoderado] = useState(false);
  const [uso, setUso] = useState(false);
  const [correo, setCorreo] = useState(false);
  const [wsp, setWsp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [no, setNo] = useState(false);
  const nombres = pendientes.map((p) => p.nombre).join(", ");

  async function aceptar() {
    setNo(false);
    if (!autoriza || !apoderado) { setErr("Marca las dos casillas obligatorias para continuar."); return; }
    setBusy(true); setErr("");
    const { error } = await createClient().rpc("fam_consentir", { p_autoriza: autoriza, p_apoderado: apoderado, p_mi_espacio: uso, p_correo: correo, p_whatsapp: wsp });
    setBusy(false);
    if (error) { setErr("No se pudo guardar. Intenta de nuevo."); return; }
    router.refresh();
  }

  return (
    <div className="wrap" style={{ padding: "32px 20px 64px" }}>
      <div className="cf">
        <div className="cf-h">
          <span className="cf-k"><Icon n="verified_user" size={18} />Mi espacio</span>
          <h1>Antes de entrar</h1>
          <p>Para cuidar a {pendientes.length > 1 ? "tus hijos" : "tu hijo o hija"} necesitamos tu permiso. Son dos casillas y un toque.</p>
        </div>
        <div className="cf-b">
          <p className="cf-p">Tatiana Contreras Jacovi guardará datos de salud de {nombres ? <b>{nombres}</b> : "tu hijo o hija"} solo para su acompañamiento. Nadie más los ve. Si subes trabajos de tu hijo o hija (fotos, PDF o Word), solo los ve su psicóloga y se borran 90 días después de revisados.</p>
          <div className="cf-chips">{["Notas de sesión", "Metas", "Tareas", "Asistencia", "Pagos", "Trabajos y fotos"].map((t) => <span key={t}>{t}</span>)}</div>

          <div className="cf-t">Obligatorio</div>
          <label className={`cf-o${autoriza ? " on" : ""}`}><input type="checkbox" checked={autoriza} onChange={(e) => setAutoriza(e.target.checked)} /><span>Autorizo el tratamiento de los datos de salud de mi hijo o hija (Ley 29733).</span></label>
          <label className={`cf-o${apoderado ? " on" : ""}`}><input type="checkbox" checked={apoderado} onChange={(e) => setApoderado(e.target.checked)} /><span>Soy madre, padre o apoderado legal y lo que declaro es verdad.</span></label>

          <div className="cf-t">Opcional</div>
          <label className={`cf-o opc${uso ? " on" : ""}`}><input type="checkbox" checked={uso} onChange={(e) => setUso(e.target.checked)} /><span>Quiero usar Mi espacio para ver tareas y avances.</span></label>
          <label className={`cf-o opc${correo ? " on" : ""}`}><input type="checkbox" checked={correo} onChange={(e) => setCorreo(e.target.checked)} /><span>Acepto avisos por correo.</span></label>
          <label className={`cf-o opc${wsp ? " on" : ""}`}><input type="checkbox" checked={wsp} onChange={(e) => setWsp(e.target.checked)} /><span>Acepto avisos por WhatsApp al {CONTACTO.telefono}.</span></label>

          <div className="cf-n"><Icon n="info" size={22} /><div><b>Si no aceptas:</b> no podrás entrar a Mi espacio, pero la atención de tu hijo o hija sigue igual con Tatiana. Puedes aceptar más adelante, y retirar tu permiso cuando quieras escribiendo a {CONTACTO.correo}.</div></div>

          <button type="button" className="btn btn-pri cf-bt" onClick={aceptar} disabled={busy}>{busy ? "Guardando..." : "Acepto y entrar"}</button>
          <button type="button" className="cf-no" onClick={() => { setErr(""); setNo(true); }}>No acepto por ahora</button>
          {err && <div className="msg msg-err" role="alert" style={{ marginTop: 10 }}><Icon n="info" />{err}</div>}
          {no && (
            <div className="msg msg-ok" role="status" style={{ marginTop: 10 }}>
              <Icon n="check_circle" />
              <span>Entendido. No guardamos nada y la atención sigue igual. Puedes volver cuando quieras. <Link href="/">Ir al inicio</Link></span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
