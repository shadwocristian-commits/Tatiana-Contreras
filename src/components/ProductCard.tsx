import Link from "next/link";
import { AREA_LABEL, type Product } from "@/lib/types";
import { Icon } from "@/components/Icons";
import { priceLabel } from "@/lib/pagos";
import SaveButton from "@/components/SaveButton";

export function Stars({ value }: { value: number }) {
  const n = Math.round(value);
  return <span className="stars" aria-hidden="true">{"★".repeat(n)}{"☆".repeat(5 - n)}</span>;
}

export function RatingLine({ p }: { p: Pick<Product, "rating_avg" | "rating_count"> }) {
  if (p.rating_count === 0) return <span style={{ fontSize: 14, color: "var(--muted)" }}>Aún sin reseñas</span>;
  return (
    <span style={{ fontSize: 14 }}>
      <Stars value={p.rating_avg} /> <b>{Number(p.rating_avg).toFixed(1)}</b> · {p.rating_count} {p.rating_count === 1 ? "reseña" : "reseñas"}
    </span>
  );
}

export function tone(slug: string) {
  let h = 0;
  for (const c of slug) h = (h * 31 + c.charCodeAt(0)) % 3;
  return `w${h}`;
}

export default function ProductCard({ p, payments }: { p: Product; payments: boolean }) {
  const fam = p.audience === "familia";
  const label = p.status === "agotado" ? "Agotado" : p.section === "sombra" ? "Maestra sombra" : AREA_LABEL[p.area];
  return (
    <article className={"card pc" + (p.status === "agotado" ? " is-out" : "")}>
      <Link className="pc-full" href={`/tienda/productos/${p.slug}`} aria-label={`Ver material: ${p.title}`} />
      <div className={`thumb ${tone(p.slug)}${p.cover_url ? " has-img" : ""}`}>
        {p.cover_url && <img className="fg" src={p.cover_url} alt={`Portada de ${p.title}`} loading="lazy" decoding="async" />}
        <SaveButton slug={p.slug} title={p.title} />
      </div>
      <div className="card-b">
        <div className="pc-meta">
          <b>{label}</b>
          <span className={`mini ${fam ? "m-par" : "m-pub"}`}><Icon n={fam ? "family_restroom" : "groups"} />{fam ? "Solo familias" : "Público general"}</span>
        </div>
        <h3>{p.title}</h3>
        <div className="row">
          <span><b className="pc-price">{priceLabel(p, payments)}</b> <small>· {p.format}</small></span>
          {p.rating_count > 0 && <RatingLine p={p} />}
        </div>
      </div>
    </article>
  );
}

export function AudienceBadge({ a, style }: { a?: Product["audience"]; style?: React.CSSProperties }) {
  const fam = a === "familia";
  return (
    <span className={`mini ${fam ? "m-par" : "m-pub"}`} style={{ position: "absolute", left: 12, bottom: 12, zIndex: 2, ...style }}>
      <Icon n={fam ? "family_restroom" : "groups"} />{fam ? "Solo familias" : "Público en general"}
    </span>
  );
}

/** Tarjeta de candado: no lleva datos del material, solo invita a ingresar como familia. */
export function LockedCard({ kind }: { kind: "visitante" | "publico" }) {
  return (
    <article className="card locked" aria-label="Material solo para familias">
      <div className="thumb w1" />
      <div className="card-b" style={{ minHeight: 120 }}><h3>Material para familias</h3></div>
      <div className="lockov">
        <Icon n="lock" />
        <span>Material para familias</span>
        {kind === "visitante"
          ? <a className="btn btn-pri" href="/registro" style={{ color: "#fff" }}>Ingresar como familia</a>
          : <small>Tu cuenta es de público en general</small>}
      </div>
    </article>
  );
}
