"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import Tour, { type Paso } from "./Tour";
import TrabajosFamilia from "./TrabajosFamilia";
import type { Archivo } from "@/lib/trabajos";

const PASOS: Paso[] = [
  { t: "sesion", titulo: "Tu próxima sesión", texto: "Confirma con Asistiremos o pide un cambio avisando con 24 horas." },
  { t: "tareas", titulo: "Tareas y pagos", texto: "Responde la tarea de tu psicóloga y sube aquí la captura de tu pago." },
  { t: "tr-archivos", titulo: "Trabajos y fotos", texto: "En cada tarea puedes subir fotos, PDF o Word para que tu psicóloga los revise. Antes marcas la autorización." },
  { t: "pestanas", titulo: "Todo en 4 pestañas", texto: "Inicio, Avance, Tareas y Pagos. Ahí ves el progreso de tu hijo o hija." },
];
import { ANIMO_LABEL, NIVELES, OBS_LABEL, RESP_LABEL, diasHasta, fechaCorta, fechaLarga, lima, soles } from "@/lib/consultorio";

type Ses = { id: string; inicio: string; fin: string; sala: string; estado: string; cambio: boolean };
type Tar = { id: string; titulo: string; indicaciones: string | null; vence: string | null; slug: string | null; respuesta: string | null; animo: string | null; revisada: boolean };
type Pg = { id: string; concepto: string; monto: number; vence: string; estado: "pendiente" | "comprobante" | "pagado" };
export type Hijo = {
  id: string; nombre: string; edad: number | null; paquete_total: number | null; politica: boolean; estado: string; cierre: string | null; realizadas: number;
  sesiones: Ses[]; resumenes: { fecha: string; texto: string }[]; metas: { texto: string; nivel: number }[]; tareas: Tar[]; pagos: Pg[]; obs: string | null;
};
type Tab = "inicio" | "avance" | "tareas" | "pagos";
const MAX = 5 * 1024 * 1024;

export type Trabajos = { archivos: Archivo[]; comentarios: { tarea_id: string; texto: string }[] };

export default function MiEspacio({ hijos, uid, trabajos }: { hijos: Hijo[]; uid: string; trabajos?: Trabajos | null }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [tab, setTab] = useState<Tab>("inicio");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cambio, setCambio] = useState<Ses | null>(null);
  const [motivo, setMotivo] = useState("");
  const [rt, setRt] = useState<Record<string, { r: string; a: string; c: string }>>({});
  const h = hijos[Math.min(i, hijos.length - 1)];
  const sb = () => createClient();

  async function rpc(fn: string, args: Record<string, unknown>, ok: string) {
    setBusy(true); setMsg(null);
    const { error } = await sb().rpc(fn, args);
    setBusy(false);
    if (error) { setMsg({ ok: false, t: error.message.length < 140 ? error.message : "No se pudo guardar. Intenta de nuevo." }); return false; }
    setMsg({ ok: true, t: ok }); router.refresh(); return true;
  }
  async function subir(g: Pg, f: File | undefined) {
    if (!f) return;
    if (f.size > MAX) return setMsg({ ok: false, t: "El archivo pesa más de 5 MB." });
    const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
    if (!["jpg", "jpeg", "png", "webp", "pdf"].includes(ext)) return setMsg({ ok: false, t: "Sube una foto (JPG, PNG, WEBP) o un PDF." });
    setBusy(true); setMsg(null);
    const path = `${uid}/${g.id}-${Date.now()}.${ext}`;
    const up = await sb().storage.from("comprobantes").upload(path, f, { contentType: f.type || undefined });
    if (up.error) { setBusy(false); return setMsg({ ok: false, t: "No se pudo subir el archivo." }); }
    setBusy(false);
    await rpc("fam_comprobante", { p_pago: g.id, p_path: path }, "Comprobante enviado. Tu psicóloga lo confirmará.");
  }

  const prox = h.sesiones[0];
  const l = prox ? lima(prox.inicio) : null;
  const total = h.paquete_total;
  const alta = h.estado === "alta";
  const pend = h.tareas.filter((t) => !t.respuesta).length;
  const debe = h.pagos.filter((g) => g.estado !== "pagado").length;
  const tabs: [Tab, string, string, number][] = [["inicio", "Inicio", "home", 0], ["avance", "Avance", "trending_up", 0], ["tareas", "Tareas", "checklist", pend], ["pagos", "Pagos", "payments", debe]];
  const chipPago = (g: Pg) => g.estado === "pagado" ? { t: "Pagado", c: "ok" } : g.estado === "comprobante" ? { t: "En revisión", c: "warn" } : diasHasta(g.vence) < 0 ? { t: "Vencido", c: "bad" } : { t: "Por pagar", c: "warn" };

  return (
    <div className="wrap me" style={{ padding: "24px 20px 72px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}><h1 style={{ fontSize: 36, margin: "0 0 4px" }}>Mi espacio</h1><Tour pasos={PASOS} clave="vincorai-guia-mi-espacio-v2" /></div>
      {hijos.length > 1 ? (
        <div className="me-kids" role="tablist" aria-label="Hijos">
          {hijos.map((x, k) => <button key={x.id} role="tab" aria-selected={k === i} className={k === i ? "on" : ""} onClick={() => { setI(k); setMsg(null); }}>{x.nombre.split(" ")[0]}</button>)}
        </div>
      ) : <p className="me-m" style={{ margin: "0 0 12px" }}>{h.nombre}{h.edad ? ` · ${h.edad} años` : ""}</p>}

      <div className="me-tabs" role="tablist" data-tour="pestanas">
        {tabs.map(([k, t, ic, n]) => (
          <button key={k} data-tour={k === "tareas" ? "tareas" : undefined} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => { setTab(k); setMsg(null); }}>
            <Icon n={ic} size={20} />{t}{n > 0 && <b className="me-n">{n}</b>}
          </button>
        ))}
      </div>

      {msg && <div className={`msg ${msg.ok ? "msg-ok" : "msg-err"}`} role={msg.ok ? "status" : "alert"} style={{ margin: "12px 0" }}><Icon n={msg.ok ? "check_circle" : "info"} />{msg.t}</div>}

      {tab === "inicio" && (
        <div className="me-g">
          {alta && h.cierre && <section className="me-c"><h2>Mensaje de cierre</h2><p className="me-p">{h.cierre}</p></section>}
          {!alta && (
            <section className="me-c" data-tour="sesion">
              <h2>Próxima sesión</h2>
              {prox && l ? (
                <>
                  <p className="me-big">{fechaLarga(l.f)}</p>
                  <p className="me-m">{l.t} · {prox.sala}{total ? ` · Sesión ${h.realizadas + 1} de ${total}` : ""}</p>
                  {prox.cambio ? <span className="me-chip warn">Cambio solicitado</span> : prox.estado === "confirmada" ? <span className="me-chip ok">Asistencia confirmada</span> : (
                    <div className="me-row">
                      <button className="btn btn-ok" disabled={busy} onClick={() => rpc("fam_sesion", { p_sesion: prox.id, p_accion: "confirmar", p_motivo: null }, "Gracias, quedó confirmada.")}>Asistiremos</button>
                      <button className="btn" disabled={busy} onClick={() => { setCambio(prox); setMotivo(""); }}>Pedir cambio</button>
                    </div>
                  )}
                  {h.sesiones.length > 1 && <p className="me-m" style={{ marginTop: 10 }}>Después: {h.sesiones.slice(1, 3).map((s) => `${fechaCorta(lima(s.inicio).f)} ${lima(s.inicio).t}`).join(" · ")}</p>}
                </>
              ) : <p className="me-m">Aún no hay una sesión programada.</p>}
            </section>
          )}
          {!h.politica && !alta && (
            <section className="me-c">
              <h2>Política de cambios</h2>
              <p className="me-p">Para cambiar o cancelar una sesión, avisa con al menos 24 horas de anticipación. Así podemos ofrecer ese horario a otra familia.</p>
              <button className="btn btn-ok" disabled={busy} onClick={() => rpc("fam_politica", { p_paciente: h.id }, "Gracias, quedó registrado.")}>Entendido y de acuerdo</button>
            </section>
          )}
          {!alta && (
            <section className="me-c">
              <h2>¿Notaron avances esta semana?</h2>
              {h.obs ? <p className="me-p">Tu respuesta: <b>{OBS_LABEL[h.obs] ?? h.obs}</b>. ¡Gracias!</p> : (
                <div className="me-row">
                  {(["mucho", "poco", "aun"] as const).map((v) => <button key={v} className="btn" disabled={busy} onClick={() => rpc("fam_observacion", { p_paciente: h.id, p_valor: v }, "Gracias por contarnos.")}>{v === "mucho" ? "Sí, bastante" : v === "poco" ? "Un poco" : "Aún no"}</button>)}
                </div>
              )}
            </section>
          )}
          {h.resumenes[0] && <section className="me-c"><h2>Último resumen</h2><p className="me-m">{fechaCorta(lima(h.resumenes[0].fecha).f)}</p><p className="me-p">{h.resumenes[0].texto}</p></section>}
        </div>
      )}

      {tab === "avance" && (
        <div className="me-g">
          <section className="me-c">
            <h2>Metas</h2>
            {h.metas.map((m, k) => (
              <div key={k} className="me-meta">
                <span>{m.texto}</span>
                <div className="me-bar" role="progressbar" aria-valuemin={0} aria-valuemax={3} aria-valuenow={m.nivel} aria-label={m.texto}><i style={{ width: `${(Math.min(3, m.nivel) / 3) * 100}%` }} /></div>
                <small className="me-m">{NIVELES[Math.min(3, m.nivel)]}</small>
              </div>
            ))}
            {!h.metas.length && <p className="me-m">Tu psicóloga irá agregando las metas del proceso.</p>}
          </section>
          <section className="me-c">
            <h2>Resúmenes de sesiones</h2>
            {h.resumenes.map((r, k) => <div key={k} className="me-res"><small className="me-m">{fechaCorta(lima(r.fecha).f)}</small><p className="me-p">{r.texto}</p></div>)}
            {!h.resumenes.length && <p className="me-m">Todavía no hay resúmenes compartidos.</p>}
          </section>
          {alta && h.cierre && <section className="me-c"><h2>Mensaje de cierre</h2><p className="me-p">{h.cierre}</p></section>}
        </div>
      )}

      {tab === "tareas" && (
        <div className="me-g">
          {h.tareas.map((t) => {
            const f = rt[t.id] ?? { r: "", a: "", c: "" };
            const set = (p: Partial<typeof f>) => setRt({ ...rt, [t.id]: { ...f, ...p } });
            return (
              <section key={t.id} className="me-c">
                <h2 style={{ fontSize: 20 }}>{t.titulo}</h2>
                {t.vence && <p className="me-m" style={{ margin: 0 }}>Hasta el {fechaCorta(t.vence)}</p>}
                {t.indicaciones && <p className="me-p">{t.indicaciones}</p>}
                {t.slug && <Link className="btn cn-sm" href={`/tienda/productos/${t.slug}`} style={{ justifySelf: "start" }}><Icon n="menu_book" size={18} />Abrir material</Link>}
                {t.respuesta ? (
                  <p className="me-p" style={{ marginTop: 8 }}>Tu respuesta: <b>{RESP_LABEL[t.respuesta]}</b>{t.animo ? ` · ${ANIMO_LABEL[t.animo]}` : ""}</p>
                ) : (
                  <div className="me-f">
                    <div className="me-row" role="group" aria-label="¿Pudieron hacerla?">
                      {Object.entries(RESP_LABEL).map(([k, v]) => <button key={k} className={`btn${f.r === k ? " btn-ok" : ""}`} aria-pressed={f.r === k} onClick={() => set({ r: k })}>{v}</button>)}
                    </div>
                    <div className="me-row" role="group" aria-label="¿Cómo les fue?">
                      {Object.entries(ANIMO_LABEL).map(([k, v]) => <button key={k} className={`btn${f.a === k ? " btn-ok" : ""}`} aria-pressed={f.a === k} onClick={() => set({ a: k })}>{v}</button>)}
                    </div>
                    <textarea className="adm-in" rows={2} maxLength={500} placeholder="Comentario (opcional)" aria-label="Comentario" value={f.c} onChange={(e) => set({ c: e.target.value })} />
                    <button className="btn btn-ok" disabled={busy || !f.r} onClick={() => rpc("fam_tarea", { p_tarea: t.id, p_respuesta: f.r, p_animo: f.a || null, p_comentario: f.c || null }, "Respuesta enviada. ¡Gracias!")}>Enviar respuesta</button>
                  </div>
                )}
                {trabajos && <TrabajosFamilia pacienteId={h.id} tareaId={t.id} revisada={t.revisada} archivos={trabajos.archivos.filter((a) => a.tarea_id === t.id)} comentario={trabajos.comentarios.find((c) => c.tarea_id === t.id)?.texto ?? null} />}
              </section>
            );
          })}
          {!h.tareas.length && <section className="me-c"><p className="me-m" style={{ margin: 0 }}>No hay tareas por ahora.</p></section>}
        </div>
      )}

      {tab === "pagos" && (
        <div className="me-g">
          <p className="me-m" style={{ margin: 0 }}>Tu psicóloga te envía los datos para pagar por WhatsApp. Después sube aquí la captura o el PDF del comprobante.</p>
          {h.pagos.map((g) => {
            const c = chipPago(g);
            return (
              <section key={g.id} className="me-c">
                <div className="me-top"><h2 style={{ fontSize: 20, margin: 0 }}>{g.concepto}</h2><span className={`me-chip ${c.c}`}>{c.t}</span></div>
                <p className="me-big" style={{ fontSize: 26 }}>{soles(g.monto)}</p>
                <p className="me-m" style={{ margin: 0 }}>Vence el {fechaCorta(g.vence)}</p>
                {g.estado === "pendiente" && (
                  <label className="btn btn-ok" style={{ justifySelf: "start", cursor: "pointer" }}>
                    <Icon n="upload" size={18} />Subir comprobante
                    <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden disabled={busy} onChange={(e) => { subir(g, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                )}
              </section>
            );
          })}
          {!h.pagos.length && <section className="me-c"><p className="me-m" style={{ margin: 0 }}>No hay pagos registrados.</p></section>}
        </div>
      )}

      {cambio && (
        <div className="me-modal" role="dialog" aria-modal="true" aria-label="Pedir cambio" onClick={() => setCambio(null)}>
          <div className="me-sheet" onClick={(e) => e.stopPropagation()}>
            <h2>Pedir cambio de sesión</h2>
            <p className="me-p">Recuerda avisar con al menos 24 horas de anticipación. Tu psicóloga te propondrá un nuevo horario.</p>
            <textarea className="adm-in" rows={3} maxLength={200} placeholder="Motivo (opcional)" aria-label="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            <div className="me-row">
              <button className="btn btn-ok" disabled={busy} onClick={async () => { if (await rpc("fam_sesion", { p_sesion: cambio.id, p_accion: "cambio", p_motivo: motivo }, "Solicitud enviada. Te escribirán pronto.")) setCambio(null); }}>Enviar solicitud</button>
              <button className="btn" onClick={() => setCambio(null)}>Volver</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
