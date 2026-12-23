"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { diasHasta, fechaCorta, soles, type Paciente, type Pago } from "@/lib/consultorio";

export function chipPago(g: Pago) {
  if (g.estado === "pagado") return { t: "Pagado", c: "ok" };
  if (g.estado === "comprobante") return { t: "Comprobante por confirmar", c: "warn" };
  const d = diasHasta(g.vence);
  return d < 0 ? { t: "Vencido", c: "bad" } : d <= 3 ? { t: d === 0 ? "Vence hoy" : `Vence en ${d} días`, c: "warn" } : { t: "Al día", c: "ok" };
}

export default function ConsPagos({ p, pagos }: { p: Paciente; pagos: Pago[] }) {
  const router = useRouter();
  const [con, setCon] = useState(p.paquete_total ? `Paquete de ${p.paquete_total} sesiones` : "Sesión"); const [monto, setMonto] = useState(""); const [vence, setVence] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [url, setUrl] = useState<{ id: string; u: string } | null>(null);
  const sb = () => createClient();
  async function crear(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setBusy(true);
    const { error } = await sb().from("cons_pagos").insert({ paciente_id: p.id, concepto: con.trim(), monto: Number(monto), vence });
    setBusy(false);
    if (error) return setMsg("No se pudo guardar. Revisa el monto y la fecha.");
    setMonto(""); setVence(""); router.refresh();
  }
  async function pagar(g: Pago) { await sb().from("cons_pagos").update({ estado: "pagado", pagado_at: new Date().toISOString() }).eq("id", g.id); router.refresh(); }
  async function ver(g: Pago) {
    if (!g.comprobante_path) return;
    const { data } = await sb().storage.from("comprobantes").createSignedUrl(g.comprobante_path, 300);
    if (data?.signedUrl) setUrl({ id: g.id, u: data.signedUrl }); else setMsg("No se pudo abrir el comprobante.");
  }
  const total = pagos.filter((g) => g.estado !== "pagado").reduce((a, g) => a + Number(g.monto), 0);
  return (
    <div className="cn-2">
      <form className="adm-c cn-card cn-form" onSubmit={crear}>
        <h2>Nuevo cobro</h2>
        <label>Concepto<input className="adm-in" value={con} onChange={(e) => setCon(e.target.value)} required minLength={2} maxLength={120} /></label>
        <div className="cn-2c">
          <label>Monto en soles<input className="adm-in" value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^0-9.]/g, "").slice(0, 8))} required inputMode="decimal" /></label>
          <label>Vence<input className="adm-in" type="date" value={vence} onChange={(e) => setVence(e.target.value)} required /></label>
        </div>
        <p className="cn-m" style={{ margin: 0 }}>La familia sube su comprobante de Yape, Plin o transferencia y tú lo confirmas aquí.</p>
        {msg && <div className="adm-msg err" role="alert">{msg}</div>}
        <button className="btn btn-ok" disabled={busy}>Crear cobro</button>
      </form>
      <div className="adm-c cn-card">
        <h2>Pagos de {p.nombre}</h2>
        <small className="cn-m">Por cobrar: <b>{soles(total)}</b></small>
        <div className="cn-pl">
          {pagos.map((g) => { const c = chipPago(g); return (
            <div key={g.id} style={{ flexWrap: "wrap" }}>
              <span><b>{g.concepto}</b> · {soles(g.monto)}<small>Vence {fechaCorta(g.vence)}</small></span>
              <span className={`adm-st ${c.c}`}>{c.t}</span>
              <span className="cn-row" style={{ flexBasis: "100%" }}>
                {g.estado === "comprobante" && <button className="btn cn-sm" onClick={() => ver(g)}>Ver comprobante</button>}
                {g.estado !== "pagado" && <button className="btn btn-ok cn-sm" onClick={() => pagar(g)}>{g.estado === "comprobante" ? "Confirmar pago" : "Marcar pagado"}</button>}
                {url?.id === g.id && <a className="btn cn-sm" href={url.u} target="_blank" rel="noopener noreferrer">Abrir archivo</a>}
              </span>
            </div>
          ); })}
          {!pagos.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay cobros.</p>}
        </div>
      </div>
    </div>
  );
}
