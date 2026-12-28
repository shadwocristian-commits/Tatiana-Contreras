"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import { ANIMO_LABEL, RESP_LABEL, fechaCorta, lima, type Paciente, type Tarea } from "@/lib/consultorio";
import { ACEPTA, MAX_POR_TAREA, enlace, icono, preparar, subirArchivo, tam, type Archivo } from "@/lib/trabajos";

const COLS = "id,tarea_id,subido_por,nombre,tipo,bytes,path,created_at";

export default function ConsTareas({ p, tareas, productos }: { p: Paciente; tareas: Tarea[]; productos: { id: string; title: string }[] }) {
  const router = useRouter();
  const sb = () => createClient();
  const [prod, setProd] = useState(""); const [tit, setTit] = useState(""); const [ind, setInd] = useState(""); const [vence, setVence] = useState("");
  const [propio, setPropio] = useState<File | null>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const [archs, setArchs] = useState<Archivo[] | null>(null); // null = la función de archivos aún no está activa
  const [coment, setComent] = useState<Record<string, string>>({});
  const pick = useRef<HTMLInputElement>(null);
  const pickDev = useRef<HTMLInputElement>(null);
  const [devTarea, setDevTarea] = useState("");

  const cargar = useCallback(async () => {
    const { data, error } = await createClient().from("cons_archivos").select(COLS).eq("paciente_id", p.id).order("created_at");
    setArchs(error ? null : ((data ?? []) as Archivo[]));
  }, [p.id]);
  useEffect(() => { cargar(); }, [cargar]);

  async function abrir(a: Archivo, bajar: boolean) {
    const w = bajar ? null : window.open("", "_blank");
    const u = await enlace(sb(), a.path, bajar ? a.nombre : undefined);
    if (!u) { w?.close(); return setMsg("No se pudo abrir el archivo."); }
    if (w) w.location.href = u; else window.location.href = u;
  }

  /** Sube un archivo a una tarea y lo registra como enviado por la psicóloga. */
  async function adjuntar(tareaId: string, f: File): Promise<string | null> {
    const pr = await preparar(f);
    if ("error" in pr) return pr.error;
    const s = await subirArchivo(sb(), p.id, tareaId, pr);
    if ("error" in s) return s.error;
    const { data: u } = await sb().auth.getUser();
    const { error } = await sb().from("cons_archivos").insert({ paciente_id: p.id, tarea_id: tareaId, subido_por: "psicologa", user_id: u.user?.id, path: s.path, nombre: pr.nombre, tipo: pr.tipo, bytes: pr.blob.size });
    if (error) { await sb().storage.from("trabajos").remove([s.path]); return error.message.length < 140 ? error.message : "No se pudo guardar el archivo."; }
    return null;
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    const titulo = prod ? productos.find((x) => x.id === prod)?.title ?? "" : tit.trim();
    if (titulo.length < 2) return setMsg("Elige un material o escribe el nombre de la tarea.");
    setBusy(true);
    const { data, error } = await sb().from("cons_tareas").insert({ paciente_id: p.id, product_id: prod || null, titulo, indicaciones: ind.trim() || null, vence: vence || null }).select("id").single();
    if (error || !data) { setBusy(false); return setMsg("No se pudo guardar la tarea."); }
    let aviso = "";
    if (propio) { const er = await adjuntar(data.id, propio); if (er) aviso = `La tarea se creó, pero el archivo no se pudo subir: ${er}`; }
    setBusy(false);
    setProd(""); setTit(""); setInd(""); setVence(""); setPropio(null); if (pick.current) pick.current.value = "";
    if (aviso) setMsg(aviso);
    await cargar(); router.refresh();
  }

  async function devolver(f: File | undefined) {
    if (pickDev.current) pickDev.current.value = "";
    if (!f || !devTarea) return;
    setBusy(true); setMsg("");
    const er = await adjuntar(devTarea, f);
    setBusy(false);
    if (er) return setMsg(er);
    await cargar();
  }

  async function quitarArchivo(a: Archivo) {
    setBusy(true); setMsg("");
    const { error } = await sb().from("cons_archivos").delete().eq("id", a.id);
    if (error) { setBusy(false); return setMsg("No se pudo quitar el archivo."); }
    await sb().storage.from("trabajos").remove([a.path]);
    setBusy(false); await cargar();
  }

  async function guardarComentario(t: Tarea) {
    const txt = (coment[t.id] ?? t.comentario_psicologa ?? "").trim();
    setBusy(true); setMsg("");
    const { error } = await sb().from("cons_tareas").update({ comentario_psicologa: txt || null }).eq("id", t.id);
    setBusy(false);
    if (error) return setMsg("No se pudo guardar el comentario.");
    router.refresh();
  }

  async function revisar(t: Tarea) {
    const txt = (coment[t.id] ?? t.comentario_psicologa ?? "").trim();
    const cambio: { revisada: boolean; comentario_psicologa?: string | null } = { revisada: true };
    if (archs) cambio.comentario_psicologa = txt || null;
    const { error } = await sb().from("cons_tareas").update(cambio).eq("id", t.id);
    if (error) return setMsg("No se pudo marcar como revisada.");
    router.refresh();
  }

  const fila = (a: Archivo, puedeQuitar: boolean) => (
    <li key={a.id} className="tb-f">
      <Icon n={icono(a.tipo)} size={20} />
      <span className="tb-n"><b>{a.nombre}</b><small>{tam(a.bytes)}</small></span>
      <button type="button" className="btn cn-sm" onClick={() => abrir(a, false)}>Ver</button>
      <button type="button" className="btn cn-sm" onClick={() => abrir(a, true)}>Descargar</button>
      {puedeQuitar && <button type="button" className="btn cn-sm tb-x" disabled={busy} onClick={() => quitarArchivo(a)} aria-label={`Quitar ${a.nombre}`}>Quitar</button>}
    </li>
  );

  return (
    <div className="cn-2">
      <form className="adm-c cn-card cn-form" onSubmit={crear}>
        <h2>Asignar tarea</h2>
        <p className="cn-m" style={{ margin: 0 }}>La familia la verá en Mi espacio y responderá si la hizo y cómo les fue.</p>
        <label>{archs ? "Opción 1: elegir un material de la tienda" : "Material de la tienda"}
          <select className="adm-in" value={prod} onChange={(e) => setProd(e.target.value)}><option value="">Otra tarea (escribirla)</option>{productos.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
        </label>
        {!prod && <label>Nombre de la tarea<input className="adm-in" value={tit} onChange={(e) => setTit(e.target.value)} maxLength={160} placeholder="Por ejemplo: leer un cuento antes de dormir" /></label>}
        {archs && (
          <div className="tb-op">
            <span className="tb-h" style={{ margin: 0 }}>Opción 2: subir tu propio archivo (opcional)</span>
            <input ref={pick} type="file" accept={ACEPTA} hidden onChange={(e) => setPropio(e.target.files?.[0] ?? null)} />
            <div className="cn-row">
              <button type="button" className="btn cn-sm" onClick={() => pick.current?.click()}><Icon n="upload_file" size={18} />{propio ? "Cambiar archivo" : "Subir archivo"}</button>
              {propio && <><span className="cn-m">{propio.name}</span><button type="button" className="btn cn-sm tb-x" onClick={() => { setPropio(null); if (pick.current) pick.current.value = ""; }}>Quitar</button></>}
            </div>
            <small className="cn-m">Foto, PDF o Word (.docx), hasta 10 MB. La familia podrá verlo y descargarlo.</small>
          </div>
        )}
        <label>Indicaciones (opcional)<textarea className="adm-in" rows={3} value={ind} onChange={(e) => setInd(e.target.value)} maxLength={1000} placeholder="Cómo hacerla, cuántas veces, qué observar." /></label>
        <label>Fecha límite (opcional)<input className="adm-in" type="date" value={vence} onChange={(e) => setVence(e.target.value)} /></label>
        {msg && <div className="adm-msg err" role="alert">{msg}</div>}
        <button className="btn btn-ok" disabled={busy}>{busy ? "Guardando…" : "Asignar tarea"}</button>
      </form>
      <div className="adm-c cn-card">
        <h2>Tareas de {p.nombre}</h2>
        <input ref={pickDev} type="file" accept={ACEPTA} hidden onChange={(e) => devolver(e.target.files?.[0])} />
        {tareas.map((t) => {
          const mine = (archs ?? []).filter((a) => a.tarea_id === t.id);
          const deFam = mine.filter((a) => a.subido_por === "familia");
          const dePsi = mine.filter((a) => a.subido_por === "psicologa");
          const puedeRev = !t.revisada && (!!t.respuesta || deFam.length > 0);
          return (
            <div key={t.id} className="cn-nota">
              <b>{t.titulo}</b>
              <div className="cn-row" style={{ margin: "4px 0" }}>
                {t.respuesta ? <span className={`adm-st ${t.respuesta === "hecho" ? "ok" : "warn"}`}>{RESP_LABEL[t.respuesta]}</span> : <span className="adm-st">Pendiente</span>}
                {t.animo && <span className="adm-st">{ANIMO_LABEL[t.animo]}</span>}
                {t.vence && <small className="cn-m">Hasta {fechaCorta(t.vence)}</small>}
              </div>
              {t.comentario && <p className="cn-fam" style={{ margin: "4px 0" }}><b>La familia dice:</b> {t.comentario}</p>}
              {t.respondida_at && <small className="cn-m">Respondida el {fechaCorta(lima(t.respondida_at).f)}</small>}
              {archs && (
                <div className="tb">
                  {deFam.length > 0 && <><h3 className="tb-h">Trabajo de la familia</h3><ul className="tb-l">{deFam.map((a) => fila(a, false))}</ul></>}
                  {dePsi.length > 0 && <><h3 className="tb-h">Lo que enviaste</h3><ul className="tb-l">{dePsi.map((a) => fila(a, true))}</ul></>}
                  <label className="tb-c">Comentario para la familia
                    <textarea className="adm-in" rows={2} maxLength={1000} placeholder="Qué les pareció, qué seguir haciendo." value={coment[t.id] ?? t.comentario_psicologa ?? ""} onChange={(e) => setComent({ ...coment, [t.id]: e.target.value })} />
                  </label>
                  <div className="cn-row">
                    <button type="button" className="btn cn-sm" disabled={busy} onClick={() => guardarComentario(t)}>Guardar comentario</button>
                    {mine.filter((a) => a.tarea_id === t.id && a.subido_por === "psicologa").length < MAX_POR_TAREA && (
                      <button type="button" className="btn cn-sm" disabled={busy} onClick={() => { setDevTarea(t.id); setTimeout(() => pickDev.current?.click(), 0); }}><Icon n="upload_file" size={18} />Devolver un archivo</button>
                    )}
                  </div>
                </div>
              )}
              {puedeRev && <div style={{ marginTop: 6 }}><button className="btn cn-sm" onClick={() => revisar(t)}>Marcar como revisada</button></div>}
              {t.revisada && <small className="cn-m"> · Revisada</small>}
            </div>
          );
        })}
        {!tareas.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay tareas.</p>}
      </div>
    </div>
  );
}
