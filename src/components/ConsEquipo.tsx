"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";

type Ps = { id: string; nombre: string; profile_id: string | null };
const Paso = ({ n, children }: { n: number; children: React.ReactNode }) => <li><span className="cn-n">{n}</span><span>{children}</span></li>;

export default function ConsEquipo({ psicologas, yo, correoOk, hayServicio }: { psicologas: Ps[]; yo: string; correoOk: boolean; hayServicio: boolean }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(""); const [em, setEm] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState(""); const [bien, setBien] = useState(""); const [busy, setBusy] = useState(false);
  const sb = () => createClient();
  const yaVinculada = psicologas.some((p) => p.profile_id === yo);
  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) {
    setBusy(true); setMsg(""); setBien("");
    const { error } = await fn(); setBusy(false);
    if (error) return setMsg(error.message.length < 140 ? error.message : "No se pudo guardar.");
    setBien(ok); router.refresh();
  }
  return (
    <>
      <div className="adm-c cn-card">
        <h2>Psicólogas del consultorio</h2>
        <p className="cn-m" style={{ margin: 0 }}>Cada psicóloga con cuenta vinculada ve solo sus pacientes, sus notas y sus tareas. De las demás solo ve que el horario está “Ocupado”. Las cuentas de administración sin psicóloga vinculada ven agenda, pacientes y pagos, pero no notas ni tareas.</p>
        <div className="cn-pl">
          {psicologas.map((p) => (
            <div key={p.id} style={{ flexWrap: "wrap" }}>
              <span><b>{p.nombre}</b><small>{p.profile_id === yo ? "Es tu cuenta" : p.profile_id ? "Cuenta vinculada" : "Sin cuenta vinculada (cualquier admin ve sus notas)"}</small></span>
              <span className="cn-row">
                {!p.profile_id && !yaVinculada && <button className="btn btn-ok cn-sm" disabled={busy} onClick={() => run(() => sb().rpc("cons_reclamar_psicologa", { p_ps: p.id }), "Listo, tu cuenta quedó vinculada.")}>Soy yo</button>}
              </span>
              {!p.profile_id && (
                <form className="cn-f" style={{ flexBasis: "100%" }} onSubmit={(e) => { e.preventDefault(); run(() => sb().rpc("cons_vincular_psicologa", { p_ps: p.id, p_email: em[p.id] ?? "" }), "Cuenta vinculada."); }}>
                  <input className="adm-in" type="email" required placeholder="Correo de su cuenta (Equipo admin)" value={em[p.id] ?? ""} onChange={(e) => setEm({ ...em, [p.id]: e.target.value })} aria-label={`Correo de ${p.nombre}`} />
                  <button className="btn cn-sm" disabled={busy}>Vincular cuenta</button>
                </form>
              )}
            </div>
          ))}
        </div>
        <form className="cn-f" onSubmit={(e) => { e.preventDefault(); run(() => sb().from("cons_psicologas").insert({ nombre: nombre.trim() }), "Psicóloga agregada.").then(() => setNombre("")); }}>
          <input className="adm-in" placeholder="Nombre de una nueva psicóloga" value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength={2} maxLength={120} aria-label="Nueva psicóloga" />
          <button className="btn btn-ok" disabled={busy}><Icon n="person_add" size={20} />Agregar</button>
        </form>
        {msg && <div className="adm-msg err" role="alert">{msg}</div>}{bien && <div className="adm-msg ok" role="status">{bien}</div>}
      </div>
      <div className="adm-c cn-card">
        <h2>Avisos automáticos por correo</h2>
        <p className="cn-m" style={{ margin: 0 }}>Estado: <b>{correoOk ? "correo configurado" : "falta configurar el correo"}</b> · Envío diario: <b>{hayServicio ? "listo" : "falta configurar"}</b></p>
        {!correoOk && (
          <>
            <p style={{ margin: 0 }}>Para que la web envíe correos desde tu Gmail, agrega estas dos variables en Vercel (Settings, Environment Variables) del proyecto <b>tatiana-contreras</b>, y vuelve a desplegar:</p>
            <ol className="cn-steps-l">
              <Paso n={1}><code>MAIL_USER</code> con tu correo de Gmail.</Paso>
              <Paso n={2}><code>MAIL_PASS</code> con una contraseña de aplicación de Google (Cuenta de Google, Seguridad, Contraseñas de aplicaciones). No se escribe en el chat.</Paso>
            </ol>
          </>
        )}
        {!hayServicio && <p className="cn-m" style={{ margin: 0 }}>Para el envío automático diario a las 9:00 agrega además <code>CRON_SECRET</code> (un texto largo inventado por ti) y <code>SUPABASE_SERVICE_ROLE_KEY</code> (en Supabase, Project Settings, API Keys, clave secreta). Sin esto, puedes enviar los avisos con el botón de la pantalla Hoy.</p>}
        <p className="cn-m" style={{ margin: 0 }}>Mientras tanto, los botones de WhatsApp funcionan sin configurar nada.</p>
      </div>
    </>
  );
}
