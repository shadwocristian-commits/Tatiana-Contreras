"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import { ACEPTA, MAX_POR_TAREA, enlace, icono, preparar, subirArchivo, tam, type Archivo } from "@/lib/trabajos";

/** Archivos de una tarea en Mi espacio: lo que devuelve la psicóloga y lo que sube la familia. */
export default function TrabajosFamilia({ pacienteId, tareaId, revisada, archivos, comentario }: { pacienteId: string; tareaId: string; revisada: boolean; archivos: Archivo[]; comentario: string | null }) {
  const router = useRouter();
  const sb = () => createClient();
  const inp = useRef<HTMLInputElement>(null);
  const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const de = archivos.filter((a) => a.subido_por === "psicologa");
  const mios = archivos.filter((a) => a.subido_por === "familia");
  const caben = MAX_POR_TAREA - mios.length;

  async function abrir(a: Archivo, bajar: boolean) {
    const w = bajar ? null : window.open("", "_blank");
    const u = await enlace(sb(), a.path, bajar ? a.nombre : undefined);
    if (!u) { w?.close(); return setMsg({ ok: false, t: "No se pudo abrir el archivo. Intenta de nuevo." }); }
    if (w) w.location.href = u; else window.location.href = u;
  }

  async function elegir(lista: FileList | null) {
    const fs = Array.from(lista ?? []);
    if (inp.current) inp.current.value = "";
    if (!fs.length) return;
    if (!ok) return setMsg({ ok: false, t: "Marca la autorización antes de subir." });
    if (fs.length > caben) return setMsg({ ok: false, t: `Puedes subir ${caben} archivo${caben === 1 ? "" : "s"} más en esta tarea.` });
    setBusy(true); setMsg(null);
    let subidos = 0;
    for (const f of fs) {
      const p = await preparar(f);
      if ("error" in p) { setMsg({ ok: false, t: p.error }); break; }
      const s = await subirArchivo(sb(), pacienteId, tareaId, p);
      if ("error" in s) { setMsg({ ok: false, t: s.error }); break; }
      const { error } = await sb().rpc("fam_subir_archivo", { p_tarea: tareaId, p_path: s.path, p_nombre: p.nombre, p_tipo: p.tipo, p_bytes: p.blob.size });
      if (error) {
        await sb().storage.from("trabajos").remove([s.path]);
        setMsg({ ok: false, t: error.message.length < 140 ? error.message : "No se pudo guardar el archivo." }); break;
      }
      subidos++;
    }
    setBusy(false);
    if (subidos) { setMsg({ ok: true, t: subidos === 1 ? "Archivo enviado a tu psicóloga." : `${subidos} archivos enviados a tu psicóloga.` }); router.refresh(); }
  }

  async function quitar(a: Archivo) {
    setBusy(true); setMsg(null);
    const { data, error } = await sb().rpc("fam_quitar_archivo", { p_archivo: a.id });
    if (error) { setBusy(false); return setMsg({ ok: false, t: error.message.length < 140 ? error.message : "No se pudo quitar." }); }
    if (typeof data === "string") await sb().storage.from("trabajos").remove([data]);
    setBusy(false); setMsg({ ok: true, t: "Archivo quitado." }); router.refresh();
  }

  const fila = (a: Archivo, puedeQuitar: boolean) => (
    <li key={a.id} className="tb-f">
      <Icon n={icono(a.tipo)} size={20} />
      <span className="tb-n"><b>{a.nombre}</b><small>{tam(a.bytes)}</small></span>
      <button type="button" className="btn cn-sm" onClick={() => abrir(a, false)} disabled={busy}>Ver</button>
      <button type="button" className="btn cn-sm" onClick={() => abrir(a, true)} disabled={busy}>Descargar</button>
      {puedeQuitar && <button type="button" className="btn cn-sm tb-x" onClick={() => quitar(a)} disabled={busy} aria-label={`Quitar ${a.nombre}`}>Quitar</button>}
    </li>
  );

  return (
    <div className="tb" data-tour="tr-archivos">
      {revisada && <p className="tb-rev"><Icon n="task_alt" size={18} />Tu psicóloga ya revisó esta tarea.</p>}
      {comentario && <p className="tb-com"><b>Comentario de tu psicóloga:</b> {comentario}</p>}
      {de.length > 0 && <><h3 className="tb-h">De tu psicóloga</h3><ul className="tb-l">{de.map((a) => fila(a, false))}</ul></>}
      {(mios.length > 0 || !revisada) && <h3 className="tb-h">Mi trabajo</h3>}
      {mios.length > 0 && <ul className="tb-l">{mios.map((a) => fila(a, !revisada))}</ul>}
      {!revisada && (
        <div className="tb-up">
          {caben > 0 ? (
            <>
              <label className="cn-chk tb-ok"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />Autorizo compartir este trabajo con mi psicóloga. Se borra solo 90 días después de revisado.</label>
              <input ref={inp} type="file" accept={ACEPTA} multiple hidden onChange={(e) => elegir(e.target.files)} />
              <button type="button" className="btn" disabled={busy || !ok} onClick={() => inp.current?.click()}><Icon n="add_a_photo" size={18} />{busy ? "Subiendo…" : "Agregar archivo o tomar foto"}</button>
              <small className="me-m">Fotos, PDF o Word (.docx). Hasta {caben} más, de 10 MB cada uno.</small>
            </>
          ) : <small className="me-m">Ya llegaste al máximo de {MAX_POR_TAREA} archivos. Quita uno si quieres cambiarlo.</small>}
        </div>
      )}
      {msg && <div className={`adm-msg ${msg.ok ? "ok" : "err"}`} role={msg.ok ? "status" : "alert"}>{msg.t}</div>}
    </div>
  );
}
