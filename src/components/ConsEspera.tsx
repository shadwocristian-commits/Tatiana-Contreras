"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icons";
import { waLink, type Espera } from "@/lib/consultorio";

export default function ConsEspera({ rows }: { rows: Espera[] }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(""); const [edad, setEdad] = useState(""); const [pref, setPref] = useState(""); const [tel, setTel] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    const { error } = await createClient().from("cons_espera").insert({ nombre: nombre.trim(), edad: edad ? Number(edad) : null, preferencia: pref.trim() || null, telefono: tel.trim() || null });
    setBusy(false);
    if (error) return setErr("No se pudo guardar. Revisa el nombre.");
    setNombre(""); setEdad(""); setPref(""); setTel(""); router.refresh();
  }
  async function quitar(id: string) { await createClient().from("cons_espera").delete().eq("id", id); router.refresh(); }
  return (
    <div className="adm-c cn-card">
      <h2>Lista de espera</h2>
      <p className="cn-m">Si se cancela una sesión, ofreces ese horario por WhatsApp con un toque.</p>
      <div className="cn-pl">
        {rows.map((w) => (
          <div key={w.id}>
            <span><b>{w.nombre}</b><small>{[w.edad ? `${w.edad} años` : "", w.preferencia ? `prefiere ${w.preferencia}` : ""].filter(Boolean).join(" · ")}</small></span>
            <span className="cn-row">
              {w.telefono && <a className="btn cn-sm" href={waLink(w.telefono, `Hola, se liberó un horario en el Centro de Conexiones Vincorai para ${w.nombre}. ¿Le interesa?`)} target="_blank" rel="noopener noreferrer"><Icon n="chat" size={18} />Avisar</a>}
              <button type="button" className="btn cn-sm" onClick={() => quitar(w.id)} aria-label={`Quitar a ${w.nombre}`}>Quitar</button>
            </span>
          </div>
        ))}
        {!rows.length && <p className="cn-m" style={{ margin: 0 }}>Nadie en espera.</p>}
      </div>
      <form onSubmit={add} className="cn-f">
        <input className="adm-in" placeholder="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength={2} maxLength={120} aria-label="Nombre" />
        <input className="adm-in cn-s" placeholder="Edad" inputMode="numeric" value={edad} onChange={(e) => setEdad(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="Edad" />
        <input className="adm-in" placeholder="Prefiere (mañanas, tardes)" value={pref} onChange={(e) => setPref(e.target.value)} maxLength={120} aria-label="Preferencia" />
        <input className="adm-in" placeholder="Teléfono" inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} maxLength={30} aria-label="Teléfono" />
        <button className="btn btn-ok" disabled={busy}>Agregar</button>
      </form>
      {err && <div className="adm-msg err" role="alert">{err}</div>}
    </div>
  );
}
