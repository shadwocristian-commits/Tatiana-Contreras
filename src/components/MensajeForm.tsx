"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const TEMAS = [
  { v: "duda_material", t: "Duda sobre un material" },
  { v: "sugerencia", t: "Sugerencia" },
  { v: "otro", t: "Otro" },
];

export default function MensajeForm({ material }: { material?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    const f = new FormData(e.currentTarget);
    if (f.get("web")) return; // trampa para robots
    const g = (k: string) => String(f.get(k) ?? "").trim();
    let last = 0;
    try { last = Number(localStorage.getItem("msg_ts") ?? 0); } catch {}
    if (Date.now() - last < 45000) return setError("Espera unos segundos antes de enviar otro mensaje.");
    if (g("nombre").length < 2) return setError("Escribe tu nombre.");
    if (!/^\S+@\S+\.\S+$/.test(g("email"))) return setError("Revisa tu correo, parece incompleto.");
    if (g("mensaje").length < 10) return setError("Cuéntanos un poco más (mínimo 10 letras).");
    setBusy(true);
    const { error: err } = await createClient().from("mensajes").insert({
      nombre: g("nombre"), email: g("email"), tema: g("tema"), material: g("material") || null, mensaje: g("mensaje"),
    });
    setBusy(false);
    if (err) return setError("No pudimos enviar tu mensaje ahora. Inténtalo de nuevo en un momento o escríbenos al correo.");
    try { localStorage.setItem("msg_ts", String(Date.now())); } catch {}
    setOk(true);
  }

  if (ok) return (
    <div className="msg msg-ok" role="status" style={{ display: "block" }}>
      <b>¡Gracias! Recibimos tu mensaje.</b><br />Lo leemos y te respondemos por correo.
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="adm-form" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <input name="web" tabIndex={-1} autoComplete="off" style={{ position: "absolute", left: -9999 }} aria-hidden />
      <label className="af">Tu nombre<input name="nombre" required minLength={2} maxLength={120} autoComplete="name" /></label>
      <label className="af">Correo para responderte<input name="email" type="email" required maxLength={160} autoComplete="email" /></label>
      <label className="af">Sobre qué es
        <select name="tema" defaultValue={material ? "duda_material" : "duda_material"}>{TEMAS.map((t) => <option key={t.v} value={t.v}>{t.t}</option>)}</select>
      </label>
      {material && <label className="af">Material<input name="material" defaultValue={material} maxLength={200} /></label>}
      <label className="af">Mensaje<textarea name="mensaje" rows={5} required minLength={10} maxLength={2000} /></label>
      {error && <div className="msg msg-err" role="alert">{error}</div>}
      <button className="btn btn-cta" disabled={busy}>{busy ? "Enviando…" : "Enviar mensaje"}</button>
    </form>
  );
}
