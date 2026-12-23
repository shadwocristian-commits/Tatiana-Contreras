"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type Msg = { id: string; created_at: string; nombre: string; email: string; tema: string; material: string | null; mensaje: string; estado: string };
const TEMA: Record<string, string> = { duda_material: "Duda sobre un material", sugerencia: "Sugerencia", otro: "Otro" };

export default function MensajesAdmin({ rows }: { rows: Msg[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  async function atender(m: Msg) {
    setBusy(m.id);
    await createClient().from("mensajes").update({ estado: "atendido", atendido_at: new Date().toISOString() }).eq("id", m.id);
    setBusy(""); router.refresh();
  }
  if (!rows.length) return <div className="adm-c"><p style={{ margin: 0 }}>Aún no hay mensajes.</p></div>;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {rows.map((m) => (
        <div key={m.id} className="adm-c" style={{ display: "grid", gap: 8 }}>
          <div><span className={`adm-st ${m.estado === "atendido" ? "st-publicado" : "st-agotado"}`}>{m.estado === "atendido" ? "Atendido" : "Pendiente"}</span> · {TEMA[m.tema] ?? m.tema} · {new Date(m.created_at).toLocaleString("es-PE")}</div>
          <div style={{ fontSize: 14 }}>{m.nombre} · <a href={`mailto:${m.email}`}>{m.email}</a></div>
          {m.material && <div style={{ fontSize: 14 }}><b>Material:</b> {m.material}</div>}
          <div style={{ whiteSpace: "pre-line" }}>{m.mensaje}</div>
          {m.estado === "pendiente" && <button className="btn btn-ok" disabled={busy === m.id} onClick={() => atender(m)}>Marcar como atendido</button>}
        </div>
      ))}
    </div>
  );
}
