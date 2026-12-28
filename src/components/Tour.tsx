"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";

export type Paso = { t: string; titulo: string; texto: string };

export default function Tour({ pasos, clave, etiqueta = "Guía", retraso = 700 }: { pasos: Paso[]; clave: string; etiqueta?: string; retraso?: number }) {
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  const [lista, setLista] = useState<Paso[]>([]);
  const [pos, setPos] = useState<{ hl: React.CSSProperties; tip: React.CSSProperties } | null>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const prev = useRef<HTMLElement | null>(null);

  const abrir = useCallback(() => {
    const ok = pasos.filter((p) => document.querySelector(`[data-tour="${p.t}"]`));
    if (!ok.length) return;
    prev.current = document.activeElement as HTMLElement;
    setLista(ok); setI(0); setOn(true);
  }, [pasos]);
  const cerrar = useCallback(() => {
    setOn(false);
    try { localStorage.setItem(clave, "1"); } catch {}
    prev.current?.focus?.();
  }, [clave]);

  useEffect(() => {
    let visto = false;
    try { visto = localStorage.getItem(clave) === "1"; } catch {}
    if (!visto) { const id = setTimeout(() => { if (!document.querySelector(".tr-ov")) abrir(); }, retraso); return () => clearTimeout(id); }
  }, [clave, abrir, retraso]);

  const medir = useCallback(() => {
    const p = lista[i]; if (!p) return;
    const el = document.querySelector(`[data-tour="${p.t}"]`) as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect(), pd = 6;
    const tw = Math.min(340, window.innerWidth - 24), th = tipRef.current?.offsetHeight ?? 220;
    let top = r.bottom + pd + 12;
    if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - pd - 12 - th);
    const left = Math.min(Math.max(12, r.left), window.innerWidth - tw - 12);
    setPos({ hl: { left: r.left - pd, top: r.top - pd, width: r.width + pd * 2, height: r.height + pd * 2 }, tip: { left, top, width: tw } });
  }, [lista, i]);

  useEffect(() => {
    if (!on) return;
    const el = document.querySelector(`[data-tour="${lista[i]?.t}"]`) as HTMLElement | null;
    el?.scrollIntoView({ block: "center", behavior: "auto" });
    const ids = [60, 350, 800].map((ms) => setTimeout(medir, ms));
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, { passive: true });
    return () => { ids.forEach(clearTimeout); window.removeEventListener("resize", medir); window.removeEventListener("scroll", medir); };
  }, [on, i, lista, medir]);

  useEffect(() => {
    if (!on) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowRight") setI((x) => Math.min(lista.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [on, lista.length, cerrar]);

  const p = lista[i];
  return (
    <>
      <button type="button" className="tr-help" onClick={abrir} aria-label={`${etiqueta}: ver la guía`} title="Ver la guía"><Icon n="help" size={22} /><span>{etiqueta}</span></button>
      {on && p && (
        <div className="tr-ov" role="presentation">
          {pos && <div className="tr-hl" style={pos.hl} />}
          <div className="tr-tip" ref={tipRef} role="dialog" aria-modal="true" aria-label="Guía" style={pos?.tip ?? { visibility: "hidden" }}>
            <div className="tr-dots" aria-hidden="true">{lista.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
            <h3>{p.titulo}</h3>
            <p>{p.texto}</p>
            <div className="tr-act">
              <button type="button" className="tr-skip" onClick={cerrar}>Omitir</button>
              <span style={{ display: "flex", gap: 8 }}>
                {i > 0 && <button type="button" className="btn cn-sm" onClick={() => setI(i - 1)}>Atrás</button>}
                <button type="button" className="btn btn-ok cn-sm" autoFocus onClick={() => (i < lista.length - 1 ? setI(i + 1) : cerrar())}>{i < lista.length - 1 ? "Siguiente" : "Terminar"}</button>
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
