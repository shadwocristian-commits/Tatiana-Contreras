"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ANIMO_LABEL, RESP_LABEL, fechaCorta, lima, type Paciente, type Tarea } from "@/lib/consultorio";

export default function ConsTareas({ p, tareas, productos }: { p: Paciente; tareas: Tarea[]; productos: { id: string; title: string }[] }) {
  const router = useRouter();
  const [prod, setProd] = useState(""); const [tit, setTit] = useState(""); const [ind, setInd] = useState(""); const [vence, setVence] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  async function crear(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    const titulo = prod ? productos.find((x) => x.id === prod)?.title ?? "" : tit.trim();
    if (titulo.length < 2) return setMsg("Elige un material o escribe el nombre de la tarea.");
    setBusy(true);
    const { error } = await createClient().from("cons_tareas").insert({ paciente_id: p.id, product_id: prod || null, titulo, indicaciones: ind.trim() || null, vence: vence || null });
    setBusy(false);
    if (error) return setMsg("No se pudo guardar la tarea.");
    setProd(""); setTit(""); setInd(""); setVence(""); router.refresh();
  }
  async function revisar(id: string) { const { error } = await createClient().from("cons_tareas").update({ revisada: true }).eq("id", id); if (error) return setMsg("No se pudo marcar como revisada."); router.refresh(); }
  return (
    <div className="cn-2">
      <form className="adm-c cn-card cn-form" onSubmit={crear}>
        <h2>Asignar tarea</h2>
        <p className="cn-m" style={{ margin: 0 }}>La familia la verá en Mi espacio y responderá si la hizo y cómo les fue.</p>
        <label>Material de la tienda
          <select className="adm-in" value={prod} onChange={(e) => setProd(e.target.value)}><option value="">Otra tarea (escribirla)</option>{productos.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
        </label>
        {!prod && <label>Nombre de la tarea<input className="adm-in" value={tit} onChange={(e) => setTit(e.target.value)} maxLength={160} placeholder="Por ejemplo: leer un cuento antes de dormir" /></label>}
        <label>Indicaciones (opcional)<textarea className="adm-in" rows={3} value={ind} onChange={(e) => setInd(e.target.value)} maxLength={1000} placeholder="Cómo hacerla, cuántas veces, qué observar." /></label>
        <label>Fecha límite (opcional)<input className="adm-in" type="date" value={vence} onChange={(e) => setVence(e.target.value)} /></label>
        {msg && <div className="adm-msg err" role="alert">{msg}</div>}
        <button className="btn btn-ok" disabled={busy}>{busy ? "Guardando…" : "Asignar tarea"}</button>
      </form>
      <div className="adm-c cn-card">
        <h2>Tareas de {p.nombre}</h2>
        {tareas.map((t) => (
          <div key={t.id} className="cn-nota">
            <b>{t.titulo}</b>
            <div className="cn-row" style={{ margin: "4px 0" }}>
              {t.respuesta ? <span className={`adm-st ${t.respuesta === "hecho" ? "ok" : "warn"}`}>{RESP_LABEL[t.respuesta]}</span> : <span className="adm-st">Pendiente</span>}
              {t.animo && <span className="adm-st">{ANIMO_LABEL[t.animo]}</span>}
              {t.vence && <small className="cn-m">Hasta {fechaCorta(t.vence)}</small>}
            </div>
            {t.comentario && <p className="cn-fam" style={{ margin: "4px 0" }}><b>La familia dice:</b> {t.comentario}</p>}
            {t.respondida_at && <small className="cn-m">Respondida el {fechaCorta(lima(t.respondida_at).f)}</small>}
            {t.respuesta && !t.revisada && <div style={{ marginTop: 6 }}><button className="btn cn-sm" onClick={() => revisar(t.id)}>Marcar como revisada</button></div>}
            {t.revisada && <small className="cn-m"> · Revisada</small>}
          </div>
        ))}
        {!tareas.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay tareas.</p>}
      </div>
    </div>
  );
}
