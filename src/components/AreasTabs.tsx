"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";

export type AreaItem = { href: string; name: string; sub: string; icon: ReactNode; soon?: boolean };

export default function AreasTabs({ terapia, sombra }: { terapia: AreaItem[]; sombra: AreaItem[] }) {
  const [tab, setTab] = useState<"terapia" | "sombra">("terapia");
  const list = tab === "terapia" ? terapia : sombra;
  return (
    <>
      <div className="sec-h">
        <h2 className="sec-t">Elige tu área</h2>
        <div className="tab2" role="tablist" aria-label="Tipo de área">
          <button type="button" role="tab" aria-selected={tab === "terapia"} className={tab === "terapia" ? "on" : ""} onClick={() => setTab("terapia")}>Terapia</button>
          <button type="button" role="tab" aria-selected={tab === "sombra"} className={tab === "sombra" ? "on" : ""} onClick={() => setTab("sombra")}>Maestra sombra</button>
        </div>
      </div>
      <div className="areas" role="tabpanel">
        {list.map((a, i) => (
          <Link key={a.href} href={a.href} className={`ar ${a.soon ? "soon" : i % 2 ? "t-honey" : "t-sage"}`}>
            <span className="ic">{a.icon}</span>
            <span><b>{a.name}</b><small>{a.sub}</small></span>
          </Link>
        ))}
      </div>
    </>
  );
}
