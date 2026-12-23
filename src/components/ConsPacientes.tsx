"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import { fechaCorta, lima, type Paciente } from "@/lib/consultorio";

export type PacRow = Paciente & { realizadas: number; proxima: string | null };
type Ps = { id: string; nombre: string };
export function Paquete({ total, usadas }: { total: number | null; usadas: number }) {
  if (!total) return <small className="cn-m">{usadas} sesiones realizadas</small>;
  return (
    <>
      <small className="cn-m"><b>Sesión {Math.min(usadas + 1, total)} de {total}</b></small>
      <div className="cn-lv" aria-hidden>{Array.from({ length: total }, (_, i) => <span key={i} className={i < usadas ? "on" : ""} />)}</div>
    </>
  );
}
const EST: Record<string, string> = { activo: "Activo", pausa: "En pausa", alta: "Alta" };

export default function ConsPacientes({ rows, psicologas }: { rows: PacRow[]; psicologas: Ps[] }) {
  const router = useRouter();
  const [f, setF] = useState("activo"); const [q, setQ] = useState(""); const [nuevo, setNuevo] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const lista = rows.filter((p) => (f === "todos" || p.estado === f) && (!q.trim() || p.nombre.toLowerCase().includes(q.trim().toLowerCase())));
  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr("");
    const d = new FormData(e.currentTarget);
    setBusy(true);
    const { data, error } = await createClient().from("cons_pacientes").insert({
      psicologa_id: String(d.get("ps")), nombre: String(d.get("nombre")).trim(), edad: d.get("edad") ? Number(d.get("edad")) : null,
      apoderado: String(d.get("apoderado")).trim() || null, telefono: String(d.get("tel")).trim() || null,
      paquete_total: d.get("paq") ? Number(d.get("paq")) : null, politica_aceptada: d.get("pol") === "on",
    }).select("id").single();
    setBusy(false);
    if (error || !data) return setErr("No se pudo guardar. Revisa el nombre y la edad.");
    router.push(`/admin/consultorio/pacientes/${data.id}`);
  }
  return (
    <>
      <div className="cn-bar">
        <nav className="adm-tabs glass" aria-label="Estado">
          {(["activo", "pausa", "alta", "todos"] as const).map((k) => <a key={k} role="button" tabIndex={0} className={f === k ? "on" : ""} onClick={() => setF(k)} onKeyDown={(e) => e.key === "Enter" && setF(k)}>{k === "todos" ? "Todos" : EST[k]} · {k === "todos" ? rows.length : rows.filter((p) => p.estado === k).length}</a>)}
        </nav>
        <div className="cn-row">
          <input className="adm-in" placeholder="Buscar paciente…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar paciente" />
          <button className="btn btn-ok" type="button" onClick={() => setNuevo(true)}><Icon n="person_add" size={20} />Nuevo paciente</button>
        </div>
      </div>
      <div className="cn-pac">
        {lista.map((p) => (
          <Link key={p.id} href={`/admin/consultorio/pacientes/${p.id}`} className="adm-c cn-pc">
            <span className="adm-av">{p.nombre.charAt(0).toUpperCase()}</span>
            <span className="cn-pi">
              <b>{p.nombre}</b>
              <small className="cn-m">{[p.edad ? `${p.edad} años` : "", p.apoderado ?? ""].filter(Boolean).join(" · ") || "Sin datos de apoderado"}</small>
              <Paquete total={p.paquete_total} usadas={p.realizadas} />
              <small className="cn-m"><Icon n="event" size={15} /> {p.proxima ? `Próxima: ${fechaCorta(lima(p.proxima).f)} ${lima(p.proxima).t}` : "Sin próxima sesión"}</small>
            </span>
            {p.estado !== "activo" && <span className="adm-st">{EST[p.estado]}</span>}
          </Link>
        ))}
        {!lista.length && <div className="adm-c"><p style={{ margin: 0 }}>{rows.length ? "No hay pacientes con ese filtro." : "Aún no hay pacientes. Crea el primero con “Nuevo paciente”."}</p></div>}
      </div>
      {nuevo && (
        <div className="cn-ov" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setNuevo(false)}>
          <form className="cn-md cn-form" onSubmit={crear}>
            <button type="button" className="cn-x" onClick={() => setNuevo(false)} aria-label="Cerrar"><Icon n="close" size={22} /></button>
            <h3>Nuevo paciente</h3>
            <label>Nombre del niño o niña<input className="adm-in" name="nombre" required minLength={2} maxLength={120} /></label>
            <div className="cn-2c">
              <label>Edad<input className="adm-in" name="edad" inputMode="numeric" pattern="[0-9]{1,2}" maxLength={2} /></label>
              <label>Sesiones del paquete<input className="adm-in" name="paq" inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3} placeholder="Opcional" /></label>
            </div>
            <label>Madre, padre o apoderado<input className="adm-in" name="apoderado" maxLength={120} /></label>
            <label>Teléfono o WhatsApp<input className="adm-in" name="tel" inputMode="tel" maxLength={30} /></label>
            {psicologas.length > 1
              ? <label>Psicóloga<select className="adm-in" name="ps">{psicologas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
              : <input type="hidden" name="ps" value={psicologas[0]?.id ?? ""} />}
            <label className="cn-chk"><input type="checkbox" name="pol" />La familia aceptó la política de cancelación (aviso con 24 horas)</label>
            {err && <div className="adm-msg err" role="alert">{err}</div>}
            <button className="btn btn-ok" disabled={busy}>{busy ? "Guardando…" : "Crear paciente"}</button>
          </form>
        </div>
      )}
    </>
  );
}
