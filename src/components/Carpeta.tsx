"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "./Icons";
import { createClient } from "@/lib/supabase/client";
import { readSaved } from "./SaveButton";
import SaveButton from "./SaveButton";

export type Item = { id: string; slug: string; title: string; format: string | null; cover_url: string | null; age_range: string | null };
const USED = "vc_used";
type Used = Record<string, string>;
function readUsed(): Used { try { const v = JSON.parse(localStorage.getItem(USED) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; } }
function writeUsed(u: Used) { try { localStorage.setItem(USED, JSON.stringify(u)); } catch { /* sin almacenamiento */ } window.dispatchEvent(new Event("vc-used")); }
const semana = (iso?: string) => !!iso && Date.now() - new Date(iso).getTime() < 7 * 86400000;

function Fila({ it, owned }: { it: Item; owned: boolean }) {
  const [used, setUsed] = useState<Used>({});
  useEffect(() => { const s = () => setUsed(readUsed()); s(); window.addEventListener("vc-used", s); return () => window.removeEventListener("vc-used", s); }, []);
  const hecho = semana(used[it.slug]);
  const toggle = () => { const u = readUsed(); if (semana(u[it.slug])) delete u[it.slug]; else u[it.slug] = new Date().toISOString(); writeUsed(u); };
  return (
    <div className="it">
      <span className="rc">{it.cover_url ? <img src={it.cover_url} alt="" loading="lazy" decoding="async" /> : <Icon n="description" />}</span>
      <div className="it-t">
        <Link href={`/tienda/productos/${it.slug}`}><b>{it.title}</b></Link>
        <small>{[it.format, it.age_range].filter(Boolean).join(", ")}</small>
      </div>
      <div className="it-a">
        {owned && <button type="button" className={"used" + (hecho ? " on" : "")} onClick={toggle} aria-pressed={hecho}><Icon n={hecho ? "check_circle" : "radio_button_unchecked"} />{hecho ? "Usado esta semana" : "Marcar como usado"}</button>}
        {owned ? <a className="btn btn-pri" href={`/api/descargas/${it.id}`} style={{ color: "#fff" }}>Descargar</a> : <><SaveButton slug={it.slug} title={it.title} /><Link className="btn" href={`/tienda/productos/${it.slug}`}>Ver</Link></>}
      </div>
    </div>
  );
}

export default function Carpeta({ mine }: { mine: Item[] }) {
  const [tab, setTab] = useState<"mios" | "guardados">("mios");
  const [saved, setSaved] = useState<Item[] | null>(null);
  const [used, setUsed] = useState<Used>({});
  useEffect(() => { const s = () => setUsed(readUsed()); s(); window.addEventListener("vc-used", s); return () => window.removeEventListener("vc-used", s); }, []);
  useEffect(() => {
    let vivo = true;
    async function load() {
      const slugs = readSaved();
      if (!slugs.length) { if (vivo) setSaved([]); return; }
      const { data } = await createClient().from("products").select("id,slug,title,format,cover_url,age_range").in("slug", slugs).eq("is_published", true);
      if (vivo) setSaved(((data ?? []) as Item[]).sort((a, b) => slugs.indexOf(b.slug) - slugs.indexOf(a.slug)));
    }
    load();
    window.addEventListener("vc-saved", load);
    return () => { vivo = false; window.removeEventListener("vc-saved", load); };
  }, []);
  const semanaN = mine.filter((m) => semana(used[m.slug])).length;
  const ownedSlugs = new Set(mine.map((m) => m.slug));
  const guardadosList = (saved ?? []).filter((s) => !ownedSlugs.has(s.slug));

  return (
    <>
      <div className="tabs2" role="tablist" aria-label="Mi carpeta">
        <button type="button" role="tab" aria-selected={tab === "mios"} className={tab === "mios" ? "on" : ""} onClick={() => setTab("mios")}>Mis materiales<i>{mine.length}</i></button>
        <button type="button" role="tab" aria-selected={tab === "guardados"} className={tab === "guardados" ? "on" : ""} onClick={() => setTab("guardados")}>Guardados<i>{saved === null ? 0 : guardadosList.length}</i></button>
      </div>
      {tab === "mios" && (
        mine.length === 0 ? (
          <div className="empty"><Icon n="folder_open" /><h2>Tu carpeta está vacía</h2><p>Cuando obtengas un material aparecerá aquí para descargarlo cuando quieras.</p><Link className="btn btn-pri" href="/tienda" style={{ color: "#fff" }}>Explorar la tienda</Link> <Link className="btn" href="/guia">Que la guía me recomiende</Link></div>
        ) : (
          <>
            <p className="rec-n">{semanaN > 0 ? `Usaste ${semanaN} ${semanaN === 1 ? "material" : "materiales"} esta semana.` : "Marca los que uses en la semana para llevar tu control."}</p>
            <div className="rec">{mine.map((m) => <Fila key={m.id} it={m} owned />)}</div>
          </>
        )
      )}
      {tab === "guardados" && (
        saved === null ? <p>Cargando…</p> : guardadosList.length === 0 ? (
          <div className="empty"><Icon n="favorite" /><h2>Aún no guardas ninguno</h2><p>Toca el corazón en cualquier material para dejarlo aquí y verlo después.</p><Link className="btn btn-pri" href="/tienda" style={{ color: "#fff" }}>Explorar la tienda</Link></div>
        ) : (
          <>
            <p className="rec-n">Se guardan en este dispositivo.</p>
            <div className="rec">{guardadosList.map((m) => <Fila key={m.id} it={m} owned={false} />)}</div>
          </>
        )
      )}
    </>
  );
}
