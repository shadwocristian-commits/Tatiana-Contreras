"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icons";

const KEY = "vc_saved";
export function readSaved(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
}
function writeSaved(list: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* sin almacenamiento */ }
  window.dispatchEvent(new Event("vc-saved"));
}

export default function SaveButton({ slug, title, variant = "icon" }: { slug: string; title: string; variant?: "icon" | "full" }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(readSaved().includes(slug));
    sync();
    window.addEventListener("vc-saved", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("vc-saved", sync); window.removeEventListener("storage", sync); };
  }, [slug]);
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const cur = readSaved();
    writeSaved(cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]);
  };
  const label = on ? `Quitar de guardados: ${title}` : `Guardar para después: ${title}`;
  if (variant === "full") {
    return (
      <button type="button" className={"btn sv-full" + (on ? " on" : "")} onClick={toggle} aria-pressed={on}>
        <Icon n="favorite" className={on ? "fill" : ""} />{on ? "Guardado" : "Guardar"}
      </button>
    );
  }
  return (
    <button type="button" className={"sv" + (on ? " on" : "")} onClick={toggle} aria-pressed={on} aria-label={label} title={on ? "Guardado" : "Guardar para después"}>
      <Icon n="favorite" className={on ? "fill" : ""} />
    </button>
  );
}
