"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icons";

export type Opt = { label: string; href: string; on: boolean; icon?: string; count?: number; soon?: boolean };
export type Group = { id: string; title: string; kind: "list" | "chips" | "switch"; open: boolean; opts: Opt[] };

function Body({ g, onPick }: { g: Group; onPick?: () => void }) {
  if (g.kind === "chips") {
    return (
      <div className="fp-chips">
        {g.opts.map((o) => (o.count === 0 && !o.on
          ? <span key={o.label} className="fp-chip off" aria-disabled="true">{o.label}</span>
          : <Link key={o.label} href={o.href} scroll={false} className={`fp-chip${o.on ? " on" : ""}`} aria-current={o.on ? "true" : undefined} onClick={onPick}>{o.label}</Link>))}
      </div>
    );
  }
  if (g.kind === "switch") {
    const o = g.opts[0];
    return <Link href={o.href} scroll={false} className={`fp-sw${o.on ? " on" : ""}`} role="switch" aria-checked={o.on} onClick={onPick}><span>{o.label}</span><i /></Link>;
  }
  return (
    <div className="fp-list">
      {g.opts.map((o) => {
        const dead = (o.soon || o.count === 0) && !o.on;
        const inner = (<>
          {o.icon && <Icon n={o.icon} />}
          <span className="fp-t">{o.label}</span>
          {o.soon ? <em className="fp-soon">Pronto</em> : o.count !== undefined ? <em>{o.count}</em> : null}
        </>);
        return dead
          ? <span key={o.label} className="fp-o off" aria-disabled="true">{inner}</span>
          : <Link key={o.label} href={o.href} scroll={false} className={`fp-o${o.on ? " on" : ""}`} aria-current={o.on ? "true" : undefined} onClick={onPick}>{inner}</Link>;
      })}
    </div>
  );
}

function Groups({ groups, onPick }: { groups: Group[]; onPick?: () => void }) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((g) => [g.id, g.open])));
  return (
    <>
      {groups.map((g) => (
        <div className="fp-g" key={g.id}>
          <button type="button" className="fp-gt" aria-expanded={!!open[g.id]} onClick={() => setOpen({ ...open, [g.id]: !open[g.id] })}>
            {g.title}<Icon n={open[g.id] ? "expand_less" : "expand_more"} />
          </button>
          {open[g.id] && <Body g={g} onPick={onPick} />}
        </div>
      ))}
    </>
  );
}

export default function FiltrosPanel({ groups, active, total, clearHref }: { groups: Group[]; active: number; total: number; clearHref: string }) {
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (!sheet) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setSheet(false);
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [sheet]);
  return (
    <>
      <div className="fp fp-d" role="region" aria-label="Filtros">
        <div className="fp-hd"><b>Filtros</b>{active > 0 && <Link href={clearHref} scroll={false}>Limpiar</Link>}</div>
        <Groups groups={groups} />
      </div>
      <button type="button" className="fp-btn" onClick={() => setSheet(true)} aria-haspopup="dialog">
        <Icon n="tune" />Filtros{active > 0 && <b>{active}</b>}
      </button>
      {sheet && (
        <div className="fp-veil" onClick={() => setSheet(false)}>
          <div className="fp-sheet" role="dialog" aria-modal="true" aria-label="Filtros" onClick={(e) => e.stopPropagation()}>
            <div className="fp-hd"><b>Filtros</b>{active > 0 && <Link href={clearHref} scroll={false}>Limpiar</Link>}</div>
            <div className="fp-scroll"><Groups groups={groups} /></div>
            <button type="button" className="fp-ok" onClick={() => setSheet(false)}>Ver {total} {total === 1 ? "material" : "materiales"}</button>
          </div>
        </div>
      )}
    </>
  );
}
