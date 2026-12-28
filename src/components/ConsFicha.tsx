"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import { Paquete } from "./ConsPacientes";
import ConsTareas from "./ConsTareas";
import ConsPagos from "./ConsPagos";
import ConsFamilia from "./ConsFamilia";
import Tour, { type Paso } from "./Tour";
import { enviarCierre } from "@/app/admin/consultorio/actions";
import { ESTADO_LABEL, NIVELES, fechaCorta, lima, type Meta, type Nota, type Obs, type Pago, type Paciente, type Sesion, type Tarea } from "@/lib/consultorio";

const PASOS_F: Paso[] = [
  { t: "f-pagos", titulo: "Pagos con fechas", texto: "Al crear un cobro eliges el día en que vence. Cuando la familia paga, pulsas Marcar pagado y eliges qué día pagó. Si pasa la fecha, el cobro aparece como Vencido." },
  { t: "f-historial", titulo: "Quitar sesiones canceladas", texto: "En el Historial, cada sesión cancelada tiene el botón Quitar. Pide confirmación y queda anotado en el registro de cambios. Las sesiones realizadas no se pueden quitar. Con Ver canceladas las muestras u ocultas." },
  { t: "f-tareas", titulo: "Tareas con archivos", texto: "Al asignar una tarea eliges un material de la tienda o subes tu propio archivo. La familia puede subir fotos, PDF o Word. Tú los ves, escribes un comentario, devuelves un archivo y marcas la tarea como revisada. Los archivos se borran solos 90 días después." },
];

type Tab = "resumen" | "notas" | "metas" | "tareas" | "pagos" | "familia" | "proceso";
const TABS: [Tab, string, string][] = [["resumen", "Resumen", "person"], ["notas", "Notas", "edit_note"], ["metas", "Metas", "flag"], ["tareas", "Tareas", "checklist"], ["pagos", "Pagos", "payments"], ["familia", "Familia", "family_restroom"], ["proceso", "Proceso", "task_alt"]];

export default function ConsFicha({ p, sesiones, notas, metas, tareas, pagos, obs, productos, tab: t0, sesionId }: { p: Paciente; sesiones: Sesion[]; notas: Nota[]; metas: Meta[]; tareas: Tarea[]; pagos: Pago[]; obs: Obs[]; productos: { id: string; title: string }[]; tab: Tab; sesionId: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(t0);
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState(""); const [busy, setBusy] = useState(false);
  const [verCan, setVerCan] = useState(true); const [quitando, setQuitando] = useState<Sesion | null>(null);
  useEffect(() => {
    if (!quitando) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setQuitando(null); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [quitando]);
  const realizadas = sesiones.filter((s) => s.estado === "realizada");
  const proximas = sesiones.filter((s) => (s.estado === "programada" || s.estado === "confirmada") && Date.parse(s.inicio) >= Date.now()).reverse();
  const conNota = new Set(notas.map((n) => n.sesion_id));
  const sinNota = realizadas.filter((s) => !conNota.has(s.id));
  const sb = () => createClient();
  async function run(fn: () => PromiseLike<{ error: unknown }>, bien: string, mal = "No se pudo guardar. Revisa los datos.") {
    setBusy(true); setMsg(""); setOk("");
    const { error } = await fn();
    setBusy(false);
    if (error) { setMsg(mal); return false; }
    setOk(bien); router.refresh(); return true;
  }
  const historial = sesiones.filter((s) => !proximas.includes(s));
  const nCan = historial.filter((s) => s.estado === "cancelada").length;
  async function quitar(s: Sesion) {
    setBusy(true); setMsg(""); setOk("");
    const { data, error } = await sb().from("cons_sesiones").delete().eq("id", s.id).eq("estado", "cancelada").select("id");
    setBusy(false); setQuitando(null);
    if (error || !data?.length) { setMsg("No se pudo quitar la sesión. Solo se pueden quitar las canceladas."); return; }
    setOk("Sesión quitada del historial."); router.refresh();
  }
  const aviso = <>{msg && <div className="adm-msg err" role="alert">{msg}</div>}{ok && <div className="adm-msg ok" role="status">{ok}</div>}</>;

  return (
    <>
      <div className="adm-c cn-head">
        <span className="adm-av cn-av">{p.nombre.charAt(0).toUpperCase()}</span>
        <div className="cn-pi"><h2 style={{ fontSize: 26 }}>{p.nombre}</h2>
          <span className="cn-m">{[p.edad ? `${p.edad} años` : "", p.apoderado ?? "", p.telefono ?? ""].filter(Boolean).join(" · ")}</span></div>
        <span className={`adm-st ${p.estado === "activo" ? "ok" : "warn"}`}>{p.estado === "activo" ? "Activo" : p.estado === "pausa" ? "En pausa" : "Alta"}</span>
        <span data-tour="f-ayuda"><Tour pasos={PASOS_F} clave="vincorai-guia-ficha-v3" etiqueta="Guía de la ficha" retraso={1600} /></span>
      </div>
      <nav className="cn-tabs cn-ft" aria-label="Ficha">
        {TABS.map(([k, l, i]) => <button key={k} type="button" data-tour={k === "pagos" ? "f-pagos" : k === "tareas" ? "f-tareas" : undefined} className={tab === k ? "on" : ""} onClick={() => { setTab(k); setMsg(""); setOk(""); }}><Icon n={i} size={20} />{l}</button>)}
      </nav>

      {tab === "resumen" && (
        <div className="cn-2">
          <form className="adm-c cn-card cn-form" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget);
            run(() => sb().from("cons_pacientes").update({ nombre: String(d.get("nombre")).trim(), edad: d.get("edad") ? Number(d.get("edad")) : null, apoderado: String(d.get("apoderado")).trim() || null, telefono: String(d.get("tel")).trim() || null, paquete_total: d.get("paq") ? Number(d.get("paq")) : null, politica_aceptada: d.get("pol") === "on" }).eq("id", p.id), "Datos guardados."); }}>
            <h2>Datos</h2>
            <label>Nombre<input className="adm-in" name="nombre" defaultValue={p.nombre} required minLength={2} maxLength={120} /></label>
            <div className="cn-2c">
              <label>Edad<input className="adm-in" name="edad" defaultValue={p.edad ?? ""} inputMode="numeric" pattern="[0-9]{1,2}" maxLength={2} /></label>
              <label>Sesiones del paquete<input className="adm-in" name="paq" defaultValue={p.paquete_total ?? ""} inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3} /></label>
            </div>
            <label>Madre, padre o apoderado<input className="adm-in" name="apoderado" defaultValue={p.apoderado ?? ""} maxLength={120} /></label>
            <label>Teléfono o WhatsApp<input className="adm-in" name="tel" defaultValue={p.telefono ?? ""} inputMode="tel" maxLength={30} /></label>
            <label className="cn-chk"><input type="checkbox" name="pol" defaultChecked={p.politica_aceptada} />Política de cancelación aceptada</label>
            {aviso}
            <button className="btn btn-ok" disabled={busy}>Guardar datos</button>
          </form>
          <div className="adm-c cn-card">
            <h2>Avance del paquete</h2>
            <Paquete total={p.paquete_total} usadas={realizadas.length} />
            <h2 style={{ marginTop: 10 }}>Próximas sesiones</h2>
            <div className="cn-pl">{proximas.slice(0, 5).map((s) => <div key={s.id}><span>{fechaCorta(lima(s.inicio).f)} · {lima(s.inicio).t}<small>{s.sala}</small></span><span className={`adm-st cn-e-${s.estado}`}>{ESTADO_LABEL[s.estado]}</span></div>)}
              {!proximas.length && <p className="cn-m" style={{ margin: 0 }}>No hay sesiones por venir. Agéndalas en la Agenda.</p>}</div>
            <div className="cn-hh">
              <h2 data-tour="f-historial">Historial</h2>
              {nCan > 0 && <label className="cn-sw"><input type="checkbox" role="switch" checked={verCan} onChange={(e) => setVerCan(e.target.checked)} /><span className="cn-sw-t" aria-hidden="true" />Ver canceladas ({nCan})</label>}
            </div>
            <div className="cn-pl">{historial.filter((s) => verCan || s.estado !== "cancelada").slice(0, 8).map((s) => <div key={s.id} style={{ flexWrap: "wrap" }}><span style={{ minWidth: 170 }}>{fechaCorta(lima(s.inicio).f)} · {lima(s.inicio).t}<small>{s.sala}</small></span>
              <span className="cn-row" style={{ gap: 8, alignItems: "center" }}><span className={`adm-st cn-e-${s.estado}`}>{ESTADO_LABEL[s.estado]}</span>
                {s.estado === "cancelada" && <button type="button" className="cn-q" onClick={() => setQuitando(s)}><Icon n="delete" size={18} />Quitar</button>}</span></div>)}
              {sesiones.length === proximas.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay historial.</p>}</div>
          </div>
        </div>
      )}

      {tab === "notas" && <Notas p={p} notas={notas} metas={metas} sinNota={sinNota} sesionId={sesionId} busy={busy} aviso={aviso} run={run} sb={sb} />}

      {tab === "metas" && (
        <div className="adm-c cn-card">
          <h2>Metas con la familia</h2>
          <p className="cn-m">Escríbelas en palabras simples. Se revisan cada 30 a 90 días junto con la familia.</p>
          {metas.map((m) => (
            <div key={m.id} className="cn-meta">
              <b>{m.texto}</b>
              <div className="cn-lv" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className={i < m.nivel ? "on" : ""} />)}</div>
              <div className="cn-opts">{NIVELES.map((n, i) => <button key={n} type="button" disabled={busy} className={m.nivel === i ? "on" : ""} onClick={() => run(() => sb().from("cons_metas").update({ nivel: i }).eq("id", m.id), "Meta actualizada.")}>{n}</button>)}</div>
            </div>
          ))}
          {!metas.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay metas.</p>}
          <form className="cn-f" onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget, v = String(new FormData(f).get("texto")).trim(); if (await run(() => sb().from("cons_metas").insert({ paciente_id: p.id, texto: v }), "Meta agregada.")) f.reset(); }}>
            <input className="adm-in" name="texto" placeholder="Por ejemplo: pedir ayuda con palabras" required minLength={3} maxLength={200} aria-label="Nueva meta" />
            <button className="btn btn-ok" disabled={busy}>Agregar meta</button>
          </form>
          {aviso}
        </div>
      )}

      {tab === "tareas" && <ConsTareas p={p} tareas={tareas} productos={productos} />}
      {tab === "pagos" && <ConsPagos p={p} pagos={pagos} />}
      {tab === "familia" && <ConsFamilia p={p} obs={obs} />}

      {tab === "proceso" && <Proceso p={p} busy={busy} aviso={aviso} run={run} sb={sb} />}
      {quitando && (
        <div className="cn-dov" role="presentation" onClick={() => !busy && setQuitando(null)}>
          <div className="cn-dlg" role="alertdialog" aria-modal="true" aria-labelledby="q-t" onClick={(e) => e.stopPropagation()}>
            <h3 id="q-t">¿Quitar esta sesión?</h3>
            <div className="cn-pl"><div><span>{fechaCorta(lima(quitando.inicio).f)} · {lima(quitando.inicio).t}<small>{quitando.sala}</small></span><span className="adm-st cn-e-cancelada">{ESTADO_LABEL.cancelada}</span></div></div>
            <p>Se quita del historial de {p.nombre}. Queda anotado en el registro de cambios, para que no se pierda el rastro.</p>
            <button type="button" className="btn cn-del" disabled={busy} onClick={() => quitar(quitando)}>Sí, quitar</button>
            <button type="button" className="btn" autoFocus disabled={busy} onClick={() => setQuitando(null)}>No, dejarla</button>
          </div>
        </div>
      )}
    </>
  );
}

type RunFn = (fn: () => PromiseLike<{ error: unknown }>, bien: string, mal?: string) => Promise<boolean>;

function Notas({ p, notas, metas, sinNota, sesionId, busy, aviso, run, sb }: { p: Paciente; notas: Nota[]; metas: Meta[]; sinNota: Sesion[]; sesionId: string; busy: boolean; aviso: React.ReactNode; run: RunFn; sb: () => ReturnType<typeof createClient> }) {
  const [priv, setPriv] = useState(""); const [fam, setFam] = useState(""); const [pub, setPub] = useState(false);
  const [ses, setSes] = useState(sesionId && sinNota.some((s) => s.id === sesionId) ? sesionId : ""); const [meta, setMeta] = useState("");
  const ult = notas[0];
  const metaTxt = (id: string | null) => metas.find((m) => m.id === id)?.texto;
  return (
    <div className="cn-2">
      <form className="adm-c cn-card cn-form" onSubmit={async (e) => { e.preventDefault();
        if (await run(() => sb().from("cons_notas").insert({ paciente_id: p.id, sesion_id: ses || null, meta_id: meta || null, privada: priv.trim(), resumen_familia: fam.trim() || null, publicada: pub && !!fam.trim() }), "Nota guardada.")) { setPriv(""); setFam(""); setPub(false); setSes(""); setMeta(""); } }}>
        <h2>Nueva nota</h2>
        {ult && <div className="cn-note"><Icon n="history" size={18} /><span><b>Nota anterior ({fechaCorta(lima(ult.created_at).f)}):</b> {ult.privada.slice(0, 120)}{ult.privada.length > 120 ? "…" : ""}</span></div>}
        <div className="cn-2c">
          <label>Sesión<select className="adm-in" value={ses} onChange={(e) => setSes(e.target.value)}><option value="">Sin sesión</option>{sinNota.map((s) => <option key={s.id} value={s.id}>{fechaCorta(lima(s.inicio).f)} {lima(s.inicio).t} (sin nota)</option>)}</select></label>
          <label>Meta trabajada<select className="adm-in" value={meta} onChange={(e) => setMeta(e.target.value)}><option value="">Ninguna</option>{metas.map((m) => <option key={m.id} value={m.id}>{m.texto}</option>)}</select></label>
        </div>
        <label>Nota privada (solo para ti)
          <textarea className="adm-in" rows={6} value={priv} onChange={(e) => setPriv(e.target.value)} required maxLength={6000} />
        </label>
        <button type="button" className="btn cn-sm" style={{ justifySelf: "start" }} onClick={() => !priv && setPriv("Datos: \nAnálisis: \nPlan: ")}><Icon n="auto_fix_normal" size={18} />Usar plantilla Datos, Análisis, Plan</button>
        <label>Resumen para la familia (opcional)
          <textarea className="adm-in" rows={3} value={fam} onChange={(e) => setFam(e.target.value)} maxLength={2000} placeholder="Palabras simples, sin datos clínicos." />
        </label>
        <label className="cn-chk"><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} />Marcar como publicable (la familia lo verá cuando se active Mi espacio)</label>
        {aviso}
        <button className="btn btn-ok" disabled={busy}>Guardar nota</button>
      </form>
      <div className="adm-c cn-card">
        <h2>Notas anteriores</h2>
        {notas.map((n) => (
          <div key={n.id} className="cn-nota">
            <small className="cn-m">{fechaCorta(lima(n.created_at).f)} · <span className={`adm-st ${n.publicada ? "ok" : ""}`}>{n.publicada ? "Publicable" : "Solo tú"}</span>{metaTxt(n.meta_id) ? ` · ${metaTxt(n.meta_id)}` : ""}</small>
            <p style={{ whiteSpace: "pre-line", margin: "4px 0" }}>{n.privada}</p>
            {n.resumen_familia && <p className="cn-fam"><b>Para la familia:</b> {n.resumen_familia}</p>}
          </div>
        ))}
        {!notas.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay notas.</p>}
      </div>
    </div>
  );
}

function Proceso({ p, busy, aviso, run, sb }: { p: Paciente; busy: boolean; aviso: React.ReactNode; run: RunFn; sb: () => ReturnType<typeof createClient> }) {
  const base = `Querida familia de ${p.nombre}:\n\nHoy cerramos este proceso. Gracias por la confianza y por el trabajo constante en casa. Celebramos los avances de ${p.nombre} y quedamos atentos si necesitan apoyo más adelante.\n\nCon cariño,\nCentro de Conexiones Vincorai`;
  const [m, setM] = useState(p.cierre_mensaje ?? base); const [conf, setConf] = useState(false);
  const alta = p.estado === "alta";
  return (
    <div className="adm-c cn-card cn-form">
      <h2>Proceso</h2>
      <div className="cn-steps" aria-hidden>{["Evaluación", "Intervención", "Seguimiento", "Alta"].map((x, i) => <span key={x} className={(alta ? 3 : p.estado === "pausa" ? 1 : 1) >= i ? "on" : ""}>{x}</span>)}</div>
      {!alta && <div className="cn-opts">{(["activo", "pausa"] as const).map((k) => <button key={k} type="button" disabled={busy} className={p.estado === k ? "on" : ""} onClick={() => run(() => sb().from("cons_pacientes").update({ estado: k }).eq("id", p.id), "Estado actualizado.")}>{k === "activo" ? "Activo" : "En pausa"}</button>)}</div>}
      {alta ? <div className="cn-note"><Icon n="task_alt" size={18} /><span>Proceso cerrado el {p.cerrado_at ? fechaCorta(lima(p.cerrado_at).f) : ""}. La familia lo ve en Mi espacio si lo tiene activo, y puedes enviarlo por correo.</span></div> : <p className="cn-m">Al cerrar, el paciente pasa a “Alta” y se guarda el mensaje de despedida para la familia.</p>}
      <label>Mensaje de cierre<textarea className="adm-in" rows={8} value={m} onChange={(e) => setM(e.target.value)} maxLength={2000} disabled={alta} /></label>
      {aviso}
      {alta
        ? <div className="cn-row">
            <button className="btn" disabled={busy} onClick={() => run(() => sb().from("cons_pacientes").update({ estado: "activo", cerrado_at: null }).eq("id", p.id), "Proceso reabierto.")}>Reabrir proceso</button>
            <button className="btn btn-ok" disabled={busy} onClick={async () => { const r = await enviarCierre(p.id); await run(async () => ({ error: r.ok ? null : true }), r.msg, r.msg); }}>{p.cierre_enviado_at ? "Enviar de nuevo por correo" : "Enviar por correo"}</button>
          </div>
        : !conf ? <button className="btn btn-ok" type="button" onClick={() => setConf(true)}>Cerrar proceso</button>
        : <div className="cn-row"><span className="cn-m">¿Confirmas el alta de {p.nombre}?</span><button className="btn btn-ok" disabled={busy} onClick={() => run(() => sb().from("cons_pacientes").update({ estado: "alta", cierre_mensaje: m.trim(), cerrado_at: new Date().toISOString() }).eq("id", p.id), "Proceso cerrado.")}>Sí, cerrar</button><button className="btn" type="button" onClick={() => setConf(false)}>Cancelar</button></div>}
    </div>
  );
}
