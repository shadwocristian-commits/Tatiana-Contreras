"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { addDias, chipPago, diasHasta, fechaCorta, hoyLima, isoLima, lima, soles, type Paciente, type Pago } from "@/lib/consultorio";

const dias = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;
const finDeMes = () => { const [y, m] = hoyLima().split("-").map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

function lineaFecha(g: Pago) {
  const v = `Vence ${fechaCorta(g.vence)}`;
  if (g.estado === "pagado") return g.pagado_at ? `${v} · Pagó el ${fechaCorta(lima(g.pagado_at).f)}` : v;
  const d = diasHasta(g.vence);
  return d < 0 ? `${v} · venció hace ${dias(-d)}` : d === 0 ? `${v} · vence hoy` : `${v} · faltan ${dias(d)}`;
}

export default function ConsPagos({ p, pagos }: { p: Paciente; pagos: Pago[] }) {
  const router = useRouter();
  const [con, setCon] = useState(p.paquete_total ? `Paquete de ${p.paquete_total} sesiones` : "Sesión"); const [monto, setMonto] = useState(""); const [vence, setVence] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [url, setUrl] = useState<{ id: string; u: string } | null>(null);
  const [marc, setMarc] = useState<string | null>(null); const [fecha, setFecha] = useState(hoyLima());
  const sb = () => createClient();
  const ultimo = pagos.find((g) => /^paquete/i.test(g.concepto)) ?? pagos[0];
  async function crear(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setBusy(true);
    const { error } = await sb().from("cons_pagos").insert({ paciente_id: p.id, concepto: con.trim(), monto: Number(monto), vence });
    setBusy(false);
    if (error) return setMsg("No se pudo guardar. Revisa el monto y la fecha.");
    setMonto(""); setVence(""); router.refresh();
  }
  function abrirPago(g: Pago) { setMsg(""); setMarc(g.id); setFecha(g.comprobante_at ? lima(g.comprobante_at).f : hoyLima()); }
  async function guardarPago(g: Pago) {
    if (!fecha || fecha > hoyLima()) return setMsg("Elige un día de pago que no sea futuro.");
    setBusy(true); setMsg("");
    const { error } = await sb().from("cons_pagos").update({ estado: "pagado", pagado_at: isoLima(fecha, "12:00") }).eq("id", g.id);
    setBusy(false);
    if (error) return setMsg("No se pudo guardar el pago. Inténtalo de nuevo.");
    setMarc(null); router.refresh();
  }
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
        <div className="cn-fd">
          <label><span>Monto en soles <b className="cn-req" aria-hidden="true">*</b></span><input className="adm-in" value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^0-9.]/g, "").slice(0, 8))} required inputMode="decimal" placeholder="Escribe el monto" /></label>
          {ultimo && <div className="cn-qk"><button type="button" onClick={() => setMonto(String(Number(ultimo.monto)))}>Usar {soles(ultimo.monto)} del último cobro</button></div>}
        </div>
        <div className="cn-fd">
          <label><span>Vence, el día que le toca pagar <b className="cn-req" aria-hidden="true">*</b></span><input className="adm-in" type="date" value={vence} onChange={(e) => setVence(e.target.value)} required /></label>
          <div className="cn-qk">
            <button type="button" onClick={() => setVence(addDias(hoyLima(), 7))}>En 7 días</button>
            <button type="button" onClick={() => setVence(addDias(hoyLima(), 15))}>En 15 días</button>
            <button type="button" onClick={() => setVence(finDeMes())}>Fin de mes</button>
          </div>
        </div>
        <div className="cn-nt">El día en que la familia pague se anota aparte, cuando confirmes el pago.</div>
        <p className="cn-m" style={{ margin: 0 }}>La familia sube su comprobante de Yape, Plin o transferencia y tú lo confirmas aquí.</p>
        {msg && !marc && <div className="adm-msg err" role="alert">{msg}</div>}
        <button className="btn btn-ok" disabled={busy}>Crear cobro</button>
      </form>
      <div className="adm-c cn-card">
        <h2>Pagos de {p.nombre}</h2>
        <small className="cn-m">Por cobrar: <b>{soles(total)}</b></small>
        <div className="cn-pl">
          {pagos.map((g) => { const c = chipPago(g); const vencido = g.estado !== "pagado" && diasHasta(g.vence) < 0; return (
            <div key={g.id} style={{ flexWrap: "wrap" }} className={marc === g.id ? "cn-pg-on" : undefined}>
              <span><b>{g.concepto}</b> · {soles(g.monto)}<small className={vencido ? "cn-late" : undefined}>{lineaFecha(g)}</small></span>
              <span className={`adm-st ${c.c}`}>{c.t}</span>
              <span className="cn-row" style={{ flexBasis: "100%" }}>
                {g.estado === "comprobante" && <button className="btn cn-sm" onClick={() => ver(g)}>Ver comprobante</button>}
                {g.estado !== "pagado" && marc !== g.id && <button className="btn btn-ok cn-sm" onClick={() => abrirPago(g)}>{g.estado === "comprobante" ? "Confirmar pago" : "Marcar pagado"}</button>}
                {url?.id === g.id && <a className="btn cn-sm" href={url.u} target="_blank" rel="noopener noreferrer">Abrir archivo</a>}
              </span>
              {marc === g.id && (
                <div className="cn-pay" style={{ flexBasis: "100%" }}>
                  <b>¿Qué día pagó?</b>
                  <div className="cn-qk">
                    <button type="button" className={fecha === hoyLima() ? "on" : ""} onClick={() => setFecha(hoyLima())}>Hoy</button>
                    <button type="button" className={fecha === addDias(hoyLima(), -1) ? "on" : ""} onClick={() => setFecha(addDias(hoyLima(), -1))}>Ayer</button>
                    {g.comprobante_at && <button type="button" className={fecha === lima(g.comprobante_at).f ? "on" : ""} onClick={() => setFecha(lima(g.comprobante_at as string).f)}>Día del comprobante</button>}
                  </div>
                  <label>Otro día<input className="adm-in" type="date" value={fecha} max={hoyLima()} onChange={(e) => setFecha(e.target.value)} /></label>
                  {g.comprobante_at && <small className="cn-m">La familia subió su comprobante el {fechaCorta(lima(g.comprobante_at).f)}.</small>}
                  {msg && <div className="adm-msg err" role="alert">{msg}</div>}
                  <span className="cn-row">
                    <button type="button" className="btn btn-ok cn-sm" disabled={busy} onClick={() => guardarPago(g)}>Guardar pago</button>
                    <button type="button" className="btn cn-sm" disabled={busy} onClick={() => { setMarc(null); setMsg(""); }}>Cancelar</button>
                  </span>
                </div>
              )}
            </div>
          ); })}
          {!pagos.length && <p className="cn-m" style={{ margin: 0 }}>Aún no hay cobros.</p>}
        </div>
      </div>
    </div>
  );
}
