"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "./Icons";
import { sirveParaEdad, EDADES } from "@/lib/edad";

export type GP = { slug: string; title: string; cover_url: string | null; category_id: string | null; age_range: string | null; format: string; section: string | null; audience: string | null; is_free: boolean; price_cents: number };
export type GC = { id: string; slug: string; name: string };

const QUIEN = [
  { k: "familia", t: "Mi hijo o hija", s: "Actividades para casa", i: "family_restroom" },
  { k: "terapia", t: "Mis pacientes o alumnos", s: "Terapia y aprendizaje", i: "psychology" },
  { k: "sombra", t: "Apoyo de maestra sombra", s: "Aula e inclusión", i: "diversity_1" },
] as const;

export default function GuiaAsistente({ products, categories }: { products: GP[]; categories: GC[] }) {
  const [paso, setPaso] = useState(0);
  const [quien, setQuien] = useState<string | null>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [edad, setEdad] = useState<number | null>(null);

  const nombre = (id: string | null) => categories.find((c) => c.id === id)?.name ?? null;
  const lista = useMemo(() => {
    const base = products.filter((p) => {
      if (quien === "sombra" && p.section !== "sombra") return false;
      if (quien === "terapia" && p.section === "sombra") return false;
      if (quien === "familia" && p.section === "sombra") return false;
      if (cat && p.category_id !== cat) return false;
      if (edad !== null && !sirveParaEdad(p.age_range, edad)) return false;
      return true;
    });
    return base;
  }, [products, quien, cat, edad]);

  const reiniciar = () => { setPaso(0); setQuien(null); setCat(null); setEdad(null); };
  const total = 3;

  return (
    <div className="cw">
      <div className="prog" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i <= Math.min(paso, total - 1) ? "on" : ""} />)}</div>

      {paso === 0 && (
        <>
          <h2>¿Para quién buscas?</h2>
          <div className="opts">
            {QUIEN.map((o) => (
              <button key={o.k} type="button" className="opt" onClick={() => { setQuien(o.k); setPaso(1); }}>
                <i aria-hidden><Icon n={o.i} /></i><b>{o.t}</b><span>{o.s}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {paso === 1 && (
        <>
          <h2>¿Qué quieres trabajar?</h2>
          <div className="opts">
            {categories.map((c) => (
              <button key={c.id} type="button" className="opt" onClick={() => { setCat(c.id); setPaso(2); }}><b>{c.name}</b></button>
            ))}
            <button type="button" className="opt" onClick={() => { setCat(null); setPaso(2); }}><b>Aún no lo sé</b><span>Ver todos los temas</span></button>
          </div>
          <button type="button" className="back" onClick={() => setPaso(0)}><Icon n="arrow_back" />Atrás</button>
        </>
      )}

      {paso === 2 && (
        <>
          <h2>¿Qué edad tiene?</h2>
          <div className="opts opts-age">
            {EDADES.map((n) => (
              <button key={n} type="button" className="opt" onClick={() => { setEdad(n); setPaso(3); }}><b>{n} años</b></button>
            ))}
            <button type="button" className="opt" onClick={() => { setEdad(null); setPaso(3); }}><b>Cualquiera</b></button>
          </div>
          <button type="button" className="back" onClick={() => setPaso(1)}><Icon n="arrow_back" />Atrás</button>
        </>
      )}

      {paso === 3 && (
        <>
          <h2>{lista.length ? (lista.length === 1 ? "Te recomiendo este material" : `Te recomiendo estos ${lista.length} materiales`) : "Aún no tenemos uno exacto"}</h2>
          {lista.length === 0 ? (
            <p>No hay materiales para esa combinación todavía. Prueba con otro tema o edad, o mira todo el catálogo.</p>
          ) : (
            <div className="res">
              {lista.map((p) => {
                const why = [nombre(p.category_id), p.age_range].filter(Boolean).join(", ");
                return (
                  <Link key={p.slug} href={`/tienda/productos/${p.slug}`} className="resrow">
                    <span className="rc">{p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" decoding="async" /> : <Icon n="description" />}</span>
                    <span className="rt"><b>{p.title}</b><small>{why ? `Por qué: ${why}.` : p.format}</small></span>
                    <span className="rp">{p.is_free || p.price_cents === 0 ? "Gratis" : "Ver"}</span>
                  </Link>
                );
              })}
            </div>
          )}
          <div className="cw-end">
            <button type="button" className="btn" onClick={reiniciar}><Icon n="restart_alt" />Empezar de nuevo</button>
            <Link className="btn btn-pri" href="/tienda" style={{ color: "#fff" }}>Ver toda la tienda</Link>
          </div>
        </>
      )}
    </div>
  );
}
