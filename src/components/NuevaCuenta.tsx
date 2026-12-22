"use client";
import { useActionState, useState } from "react";
import { crearCuenta, type NuevaState } from "@/app/admin/usuarios/actions";
import { Icon } from "@/components/Icons";

export default function NuevaCuenta() {
  const [state, action, pending] = useActionState<NuevaState, FormData>(crearCuenta, {});
  const [type, setType] = useState<"familia" | "publico" | "">("");
  const [copied, setCopied] = useState(false);
  const ok = state.ok;
  const texto = ok ? `Vincorai · Datos de acceso\nPágina: ${typeof location !== "undefined" ? location.origin : ""}/ingresar\nCorreo: ${ok.email}\nClave temporal: ${ok.password}` : "";
  async function copiar() { try { await navigator.clipboard.writeText(texto); setCopied(true); } catch {} }
  return (
    <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
      <form action={action} className="adm-c" style={{ flex: "1 1 440px" }}>
        <h2 style={{ marginBottom: 6 }}>Datos de la persona</h2>
        <div role="radiogroup" aria-label="Tipo de cuenta">
          <p className="opt-cap" style={{ marginTop: 6 }}>Tipo de cuenta <span style={{ color: "var(--coral)" }}>obligatorio</span></p>
          <div className="opts">
            {([["familia", "family_restroom", "Familia"], ["publico", "groups", "Público en general"]] as const).map(([k, ic, t]) => (
              <button key={k} type="button" role="radio" aria-checked={type === k} className={`opt${type === k ? " on" : ""}`} onClick={() => setType(k)}>
                <span className="rd"><Icon n="check" /></span><span className="oi"><Icon n={ic} size={28} /></span><b>{t}</b>
              </button>
            ))}
          </div>
          <input type="hidden" name="type" value={type} />
        </div>
        <div className="af-row"><label className="af">Nombres<input className="adm-in" name="first" required maxLength={60} placeholder="Rosa" /></label><label className="af">Apellidos<input className="adm-in" name="last" required maxLength={60} placeholder="Mamani Flores" /></label></div>
        <div className="af-row" style={{ marginTop: 12 }}><label className="af">Correo (obligatorio)<input className="adm-in" name="email" type="email" required placeholder="rosa@correo.com" /></label><label className="af">Teléfono<input className="adm-in" name="phone" inputMode="numeric" placeholder="999888777" /></label></div>
        <div className="af-row" style={{ marginTop: 12 }}><label className="af">DNI (opcional)<input className="adm-in" name="dni" inputMode="numeric" maxLength={8} /></label><label className="af">Distrito (opcional)<input className="adm-in" name="district" maxLength={80} /></label></div>
        <label className="af-chk" style={{ margin: "14px 0" }}><input type="checkbox" name="must" defaultChecked /> Pedir cambio de clave al primer ingreso</label>
        {state.error && <div className="adm-msg err" role="alert">{state.error}</div>}
        <button className="btn btn-pri" style={{ color: "#fff" }} disabled={pending || !type}>{pending ? "Creando…" : "Crear cuenta"}</button>
        <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 0 }}>La clave temporal se genera sola y se muestra una sola vez.</p>
      </form>
      {ok && (
        <section className="adm-c" style={{ flex: "1 1 340px", background: "var(--sage-l)" }} aria-live="polite">
          <h2 style={{ display: "flex", gap: 8, alignItems: "center" }}><Icon n="check_circle" />Cuenta creada</h2>
          <p style={{ color: "var(--muted)", fontWeight: 600 }}>{ok.nombre} · {ok.type === "familia" ? "Familia" : "Público en general"}. Se muestra una sola vez: cópialo o envíalo.</p>
          <pre style={{ background: "#fff", border: "2px dashed var(--cacao)", borderRadius: 18, padding: 16, whiteSpace: "pre-wrap", wordBreak: "break-word", font: "inherit", lineHeight: 1.8, margin: 0 }}>{texto}</pre>
          <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            <button type="button" className="btn" onClick={copiar}><Icon n={copied ? "done" : "content_copy"} />{copied ? "Copiado" : "Copiar"}</button>
            <a className="btn btn-pri" style={{ color: "#fff" }} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(texto)}`}><Icon n="chat" />Enviar por WhatsApp</a>
          </div>
        </section>
      )}
    </div>
  );
}
