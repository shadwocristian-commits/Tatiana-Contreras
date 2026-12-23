"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import {
  SALAS, ESTADO_LABEL, HORA_INI, HORA_FIN, addDias, diaCorto, durMin, errorAgenda, fechaLarga, finISO, isoLima, lima,
  recordatorio, waLink, type Bloqueo, type Espera, type Sesion,
} from "@/lib/consultorio";

type Pac = { id: string; nombre: string; psicologa_id: string };
type Ps = { id: string; nombre: string };
const HH = 58;
const horas = Array.from({ length: HORA_FIN - HORA_INI }, (_, i) => HORA_INI + i);
const dur = [45, 60, 90];

function disponer(list: Sesion[]) {
  const sorted = [...list].sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
  const res = new Map<string, { col: number; cols: number }>();
  let cluster: { id: string; col: number }[] = [], ends: number[] = [], cEnd = 0;
  const flush = () => { cluster.forEach((c) => res.set(c.id, { col: c.col, cols: ends.length })); cluster = []; ends = []; };
  for (const s of sorted) {
    const st = Date.parse(s.inicio), en = Date.parse(s.fin);
    if (cluster.length && st >= cEnd) flush();
    let c = ends.findIndex((e) => e <= st);
    if (c < 0) { c = ends.length; ends.push(en); } else ends[c] = en;
    cluster.push({ id: s.id, col: c }); cEnd = Math.max(cEnd, en);
  }
  flush();
  return res;
}

export default function ConsAgenda({ lunes, hoy, sesiones, bloqueos, pacientes, psicologas, espera }: {
  lunes: string; hoy: string; sesiones: Sesion[]; bloqueos: Bloqueo[]; pacientes: Pac[]; psicologas: Ps[]; espera: Espera[];
}) {
  const router = useRouter();
  const [sel, setSel] = useState<Sesion | null>(null);
  const [libre, setLibre] = useState<Sesion | null>(null);
  const [nuevo, setNuevo] = useState(false);
  const [bloq, setBloq] = useState(false);
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const dias = Array.from({ length: 6 }, (_, i) => addDias(lunes, i));
  const vis = sesiones.filter((s) => s.estado !== "cancelada" && s.estado !== "reprogramada");
  const porDia = useMemo(() => dias.map((f) => vis.filter((s) => lima(s.inicio).f === f)), [lunes, sesiones]); // eslint-disable-line react-hooks/exhaustive-deps
  const psIdx = (id: string) => Math.max(0, psicologas.findIndex((p) => p.id === id)) % 2;
  const cerrar = () => { setSel(null); setLibre(null); setNuevo(false); setBloq(false); setMsg(""); };
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && cerrar(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const open = sel || libre || nuevo || bloq;

  async function estado(s: Sesion, est: string) {
    setBusy(true); setMsg("");
    const { error } = await createClient().from("cons_sesiones").update({ estado: est, ...(est === "cancelada" ? {} : {}) }).eq("id", s.id);
    setBusy(false);
    if (error) return setMsg(errorAgenda(error));
    router.refresh();
    if (est === "cancelada") { setSel(null); setLibre(s); } else setSel({ ...s, estado: est });
  }
  async function mover(s: Sesion, f: string, t: string, sala: string) {
    setBusy(true); setMsg("");
    const ini = new Date(isoLima(f, t)).toISOString();
    const { error } = await createClient().from("cons_sesiones").update({ inicio: ini, fin: finISO(ini, durMin(s)), sala, estado: "programada", cambio_pedido: false, cambio_motivo: null }).eq("id", s.id);
    setBusy(false);
    if (error) return setMsg(errorAgenda(error));
    cerrar(); router.refresh();
  }
  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg("");
    const d = new FormData(e.currentTarget);
    const pac = pacientes.find((p) => p.id === d.get("pac")); if (!pac) return setMsg("Elige un paciente.");
    const f = String(d.get("fecha")), t = String(d.get("hora")), n = Math.min(12, Math.max(1, Number(d.get("sem")) || 1));
    const rows = Array.from({ length: n }, (_, i) => {
      const ini = new Date(isoLima(addDias(f, 7 * i), t)).toISOString();
      return { paciente_id: pac.id, psicologa_id: pac.psicologa_id, inicio: ini, fin: finISO(ini, Number(d.get("dur"))), sala: String(d.get("sala")) };
    });
    setBusy(true);
    const { error } = await createClient().from("cons_sesiones").insert(rows);
    setBusy(false);
    if (error) return setMsg(errorAgenda(error) + (n > 1 ? " No se creó ninguna de la serie." : ""));
    cerrar(); router.refresh();
  }
  async function bloquear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg("");
    const d = new FormData(e.currentTarget);
    setBusy(true);
    const { error } = await createClient().from("cons_bloqueos").insert({ fecha: String(d.get("fecha")), desde: String(d.get("desde")) || null, hasta: String(d.get("hasta")) || null, motivo: String(d.get("motivo")).trim() });
    setBusy(false);
    if (error) return setMsg("No se pudo guardar el bloqueo.");
    cerrar(); router.refresh();
  }
  async function quitarBloqueo(id: string) { await createClient().from("cons_bloqueos").delete().eq("id", id); router.refresh(); }

  const bloqueosDe = (f: string) => bloqueos.filter((b) => b.fecha === f);
  const card = (s: Sesion) => s.oculta ? (
    <div key={s.id} className="cn-ses cn-oc"><b>{lima(s.inicio).t}</b> Ocupada<small>{s.sala} · {s.oculta}</small></div>
  ) : (
    <button key={s.id} type="button" className={`cn-ses cn-e-${s.estado}`} onClick={() => { setMsg(""); setSel(s); }}>
      <b>{lima(s.inicio).t}</b> {s.paciente?.nombre}<small>{s.sala} · {ESTADO_LABEL[s.estado]}{s.cambio_pedido ? " · pide cambio" : ""}</small>
    </button>
  );
  return (
    <>
      <div className="cn-bar">
        <div className="cn-row">
          <Link className="btn cn-sm" href={`/admin/consultorio/agenda?s=${addDias(lunes, -7)}`} aria-label="Semana anterior"><Icon n="chevron_left" size={20} /></Link>
          <b className="cn-sem">{fechaLarga(lunes).replace(/^\w+ /, "")} al {fechaLarga(addDias(lunes, 5)).replace(/^\w+ /, "")}</b>
          <Link className="btn cn-sm" href={`/admin/consultorio/agenda?s=${addDias(lunes, 7)}`} aria-label="Semana siguiente"><Icon n="chevron_right" size={20} /></Link>
          <Link className="btn cn-sm" href="/admin/consultorio/agenda">Hoy</Link>
        </div>
        <div className="cn-row">
          <button className="btn cn-sm" type="button" onClick={() => { setMsg(""); setBloq(true); }}><Icon n="event_busy" size={18} />Bloquear día</button>
          <button className="btn btn-ok" type="button" onClick={() => { setMsg(""); setNuevo(true); }}><Icon n="add" size={20} />Nueva sesión</button>
        </div>
      </div>

      <div className="cn-gridw">
        <div className="cn-grid">
          <div className="cn-h" />
          {dias.map((f) => <div key={f} className={`cn-h ${f === hoy ? "hoy" : ""}`}>{diaCorto(f)} {Number(f.slice(8))}{f === hoy ? " · hoy" : ""}</div>)}
          <div className="cn-hrs">{horas.map((h) => <div key={h}>{h}:00</div>)}</div>
          {dias.map((f, di) => {
            const pos = disponer(porDia[di]);
            return (
              <div key={f} className="cn-col" style={{ height: horas.length * HH }}>
                {bloqueosDe(f).map((b) => {
                  const a = b.desde ? Number(b.desde.slice(0, 2)) + Number(b.desde.slice(3, 5)) / 60 : HORA_INI;
                  const z = b.hasta ? Number(b.hasta.slice(0, 2)) + Number(b.hasta.slice(3, 5)) / 60 : HORA_FIN;
                  return <div key={b.id} className="cn-hol" style={{ top: (Math.max(a, HORA_INI) - HORA_INI) * HH, height: (Math.min(z, HORA_FIN) - Math.max(a, HORA_INI)) * HH }}>{b.motivo}</div>;
                })}
                {porDia[di].map((s) => {
                  const l = lima(s.inicio), p = pos.get(s.id) ?? { col: 0, cols: 1 }, w = 100 / p.cols;
                  const pos2 = { top: (l.h + l.m / 60 - HORA_INI) * HH + 1, height: Math.max(26, (durMin(s) / 60) * HH - 3), left: `calc(${p.col * w}% + 3px)`, width: `calc(${w}% - 6px)` };
                  if (s.oculta) return <div key={s.id} className="cn-blk cn-oc" style={pos2}><b>{l.t}</b> Ocupada<small>{s.sala} · {s.oculta}</small></div>;
                  return (
                    <button key={s.id} type="button" onClick={() => { setMsg(""); setSel(s); }}
                      className={`cn-blk cn-p${psIdx(s.psicologa_id)} cn-e-${s.estado}`}
                      style={{ top: (l.h + l.m / 60 - HORA_INI) * HH + 1, height: Math.max(26, (durMin(s) / 60) * HH - 3), left: `calc(${p.col * w}% + 3px)`, width: `calc(${w}% - 6px)` }}>
                      <b>{l.t}</b> {s.paciente?.nombre}<small>{s.sala} · {ESTADO_LABEL[s.estado]}{s.cambio_pedido ? " · pide cambio" : ""}</small>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="cn-days">
        {dias.map((f, di) => (
          <div key={f} className="adm-c cn-dia">
            <h2 className={f === hoy ? "hoy" : ""}>{fechaLarga(f)}{f === hoy ? " · hoy" : ""}</h2>
            {bloqueosDe(f).map((b) => <div key={b.id} className="cn-hol-m">{b.motivo}{b.desde ? ` (${b.desde.slice(0, 5)} a ${b.hasta?.slice(0, 5) ?? "cierre"})` : ""}</div>)}
            {porDia[di].map(card)}
            {!porDia[di].length && !bloqueosDe(f).length && <p className="cn-m" style={{ margin: 0 }}>Sin sesiones.</p>}
          </div>
        ))}
      </div>

      {bloqueos.length > 0 && (
        <div className="adm-c cn-card">
          <h2>Días y horas bloqueados esta semana</h2>
          <div className="cn-pl">
            {bloqueos.map((b) => <div key={b.id}><span>{fechaLarga(b.fecha)} · {b.motivo}<small>{b.desde ? `${b.desde.slice(0, 5)} a ${b.hasta?.slice(0, 5) ?? "cierre"}` : "Todo el día"}</small></span><button className="btn cn-sm" type="button" onClick={() => quitarBloqueo(b.id)}>Quitar</button></div>)}
          </div>
        </div>
      )}

      {open && (
        <div className="cn-ov" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && cerrar()}>
          <div className="cn-md">
            <button type="button" className="cn-x" onClick={cerrar} aria-label="Cerrar"><Icon n="close" size={22} /></button>
            {sel && <Detalle s={sel} busy={busy} msg={msg} onEstado={estado} onMover={mover} />}
            {libre && (
              <>
                <h3>Se liberó el {fechaLarga(lima(libre.inicio).f)} a las {lima(libre.inicio).t}</h3>
                <p className="cn-m">Ofrece este horario a quien está en espera.</p>
                <div className="cn-pl">
                  {espera.map((w) => (
                    <div key={w.id}><span><b>{w.nombre}</b><small>{[w.edad ? `${w.edad} años` : "", w.preferencia ? `prefiere ${w.preferencia}` : ""].filter(Boolean).join(" · ")}</small></span>
                      {w.telefono ? <a className="btn cn-sm" target="_blank" rel="noopener noreferrer" href={waLink(w.telefono, `Hola, se liberó un horario el ${fechaLarga(lima(libre.inicio).f)} a las ${lima(libre.inicio).t} en el Centro de Conexiones Vincorai para ${w.nombre}. ¿Le interesa?`)}>Avisar</a> : <small>Sin teléfono</small>}</div>
                  ))}
                  {!espera.length && <p className="cn-m" style={{ margin: 0 }}>No hay nadie en la lista de espera.</p>}
                </div>
              </>
            )}
            {nuevo && (
              <form onSubmit={crear} className="cn-form">
                <h3>Nueva sesión</h3>
                <label>Paciente<select className="adm-in" name="pac" required defaultValue=""><option value="" disabled>Elige…</option>{pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
                <div className="cn-2c">
                  <label>Fecha<input className="adm-in" type="date" name="fecha" required defaultValue={hoy} /></label>
                  <label>Hora<input className="adm-in" type="time" name="hora" required defaultValue="09:00" step={900} min="08:00" max="19:30" /></label>
                </div>
                <div className="cn-2c">
                  <label>Duración<select className="adm-in" name="dur" defaultValue="60">{dur.map((d) => <option key={d} value={d}>{d} minutos</option>)}</select></label>
                  <label>Sala<select className="adm-in" name="sala">{SALAS.map((s) => <option key={s}>{s}</option>)}</select></label>
                </div>
                <label>Repetir cada semana<select className="adm-in" name="sem" defaultValue="1"><option value="1">Solo esta vez</option><option value="4">Durante 4 semanas</option><option value="8">Durante 8 semanas</option><option value="12">Durante 12 semanas</option></select></label>
                {msg && <div className="adm-msg err" role="alert">{msg}</div>}
                <button className="btn btn-ok" disabled={busy}>{busy ? "Guardando…" : "Guardar sesión"}</button>
              </form>
            )}
            {bloq && (
              <form onSubmit={bloquear} className="cn-form">
                <h3>Bloquear día u horas</h3>
                <p className="cn-m">Para feriados, vacaciones o cierres. Déjalo sin horas para bloquear todo el día.</p>
                <label>Fecha<input className="adm-in" type="date" name="fecha" required defaultValue={hoy} /></label>
                <div className="cn-2c"><label>Desde<input className="adm-in" type="time" name="desde" /></label><label>Hasta<input className="adm-in" type="time" name="hasta" /></label></div>
                <label>Motivo<input className="adm-in" name="motivo" required minLength={2} maxLength={80} placeholder="Feriado, vacaciones…" /></label>
                {msg && <div className="adm-msg err" role="alert">{msg}</div>}
                <button className="btn btn-ok" disabled={busy}>Guardar bloqueo</button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Detalle({ s, busy, msg, onEstado, onMover }: { s: Sesion; busy: boolean; msg: string; onEstado: (s: Sesion, e: string) => void; onMover: (s: Sesion, f: string, t: string, sala: string) => void }) {
  const l = lima(s.inicio);
  const [f, setF] = useState(l.f); const [t, setT] = useState(l.t); const [sala, setSala] = useState(s.sala);
  return (
    <>
      <h3>{s.paciente?.nombre}</h3>
      <p className="cn-m" style={{ margin: "0 0 10px" }}>{fechaLarga(l.f)} · {l.t} · {durMin(s)} min · {s.sala}</p>
      <span className={`adm-st cn-e-${s.estado}`}>{ESTADO_LABEL[s.estado]}</span>
      {s.cambio_pedido && <div className="cn-note" style={{ marginTop: 10 }}><Icon n="notifications_active" size={18} /><span>La familia pidió cambiar esta sesión{s.cambio_motivo ? `: ${s.cambio_motivo}` : ""}. Elige abajo un nuevo horario y avísales.</span></div>}
      <p className="cn-l">Cambiar estado</p>
      <div className="cn-opts">
        {(["confirmada", "realizada", "falto", "cancelada"] as const).map((k) => <button key={k} type="button" disabled={busy} className={s.estado === k ? "on" : ""} onClick={() => onEstado(s, k)}>{ESTADO_LABEL[k]}</button>)}
      </div>
      <p className="cn-l">Reprogramar</p>
      <div className="cn-2c">
        <input className="adm-in" type="date" value={f} onChange={(e) => setF(e.target.value)} aria-label="Nueva fecha" />
        <input className="adm-in" type="time" value={t} step={900} onChange={(e) => setT(e.target.value)} aria-label="Nueva hora" />
      </div>
      <div className="cn-row" style={{ marginTop: 8 }}>
        <select className="adm-in" value={sala} onChange={(e) => setSala(e.target.value)} aria-label="Sala">{SALAS.map((x) => <option key={x}>{x}</option>)}</select>
        <button type="button" className="btn btn-ok" disabled={busy || !f || !t} onClick={() => onMover(s, f, t, sala)}>Mover</button>
      </div>
      {msg && <div className="adm-msg err" role="alert" style={{ marginTop: 10 }}>{msg}</div>}
      <div className="cn-row" style={{ marginTop: 16 }}>
        {s.paciente?.telefono ? <a className="btn" target="_blank" rel="noopener noreferrer" href={waLink(s.paciente.telefono, recordatorio(s.paciente.nombre, s.inicio))}><Icon n="chat" size={20} />Recordar por WhatsApp</a> : <small className="cn-m">Sin teléfono para recordar.</small>}
        <Link className="btn" href={`/admin/consultorio/pacientes/${s.paciente_id}`}><Icon n="person" size={20} />Ver ficha</Link>
      </div>
    </>
  );
}
