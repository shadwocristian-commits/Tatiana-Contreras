import Link from "next/link";
import { createClient, getAccountKind } from "@/lib/supabase/server";
import { getCategorias, getPagosActivos } from "@/lib/publico";
import ProductCard, { LockedCard } from "@/components/ProductCard";
import type { Category, Product } from "@/lib/types";
import { EDADES, sirveParaEdad } from "@/lib/edad";

export const metadata = { title: "Tienda de materiales" };
export const dynamic = "force-dynamic";

type SP = { area?: string; cat?: string; q?: string; gratis?: string; seccion?: string; edad?: string };

export default async function Tienda({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sb = await createClient();
  const [payments, cats] = await Promise.all([getPagosActivos(), getCategorias()]);
  const categories = cats as (Category & { id: string })[];

  let query = sb.from("products").select("*").eq("is_published", true).order("created_at", { ascending: false });
  if (sp.seccion === "terapia" || sp.seccion === "sombra") query = query.eq("section", sp.seccion);
  if (sp.area === "clinica") query = query.eq("area", sp.area);
  const cat = categories.find((c) => c.slug === sp.cat);
  if (cat) query = query.eq("category_id", cat.id);
  if (sp.gratis === "1") query = query.or("is_free.eq.true,price_cents.eq.0");
  const q = (sp.q ?? "").trim().replace(/[%,()]/g, " ");
  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  const { data } = await query;
  const edad = EDADES.includes(Number(sp.edad)) ? Number(sp.edad) : null;
  const products = ((data ?? []) as Product[]).filter((x) => edad === null || sirveParaEdad(x.age_range, edad));
  const kind = await getAccountKind();
  const filtering = !!(sp.q || sp.cat || sp.gratis || sp.seccion || sp.area || edad);
  const { data: lockedN } = kind === "familia" || kind === "admin" || filtering ? { data: 0 } : await sb.rpc("locked_count");
  const locked = Math.min(Number(lockedN ?? 0), 3);

  const href = (o: Partial<SP>) => {
    const p = new URLSearchParams();
    const m = { ...sp, ...o };
    Object.entries(m).forEach(([k, v]) => v && p.set(k, v));
    return `/tienda${p.toString() ? `?${p}` : ""}`;
  };

  return (
    <div className="wrap">
      <div className="crumb"><Link href="/">Inicio</Link> / <b>Tienda</b></div>
      <h1 style={{ fontSize: 56, marginTop: 8 }}>Materiales</h1>
      <div className="shop">
        <aside className="filters" aria-label="Filtros">
          <h3>Sección</h3>
          <Link className={!sp.seccion ? "on" : ""} href={href({ seccion: undefined, area: undefined })}>Todas</Link>
          <Link className={sp.seccion === "terapia" ? "on" : ""} href={href({ seccion: "terapia", area: undefined })}>Terapia</Link>
          <Link className={sp.seccion === "sombra" ? "on" : ""} href={href({ seccion: "sombra", area: undefined })}>Maestra sombra</Link>
          <h3>Tipo de terapia</h3>
          {categories.map((c) => (
            <Link key={c.slug} className={sp.cat === c.slug ? "on" : ""} href={href({ cat: sp.cat === c.slug ? undefined : c.slug })}>{c.name}</Link>
          ))}
          <h3>Edad</h3>
          <div className="age-chips">
            {EDADES.map((n) => <Link key={n} className={edad === n ? "on" : ""} href={href({ edad: edad === n ? undefined : String(n) })}>{n} años</Link>)}
          </div>
          <h3>Precio</h3>
          <Link className={sp.gratis === "1" ? "on" : ""} href={href({ gratis: sp.gratis === "1" ? undefined : "1" })}>Solo gratis</Link>
        </aside>
        <section className="catalog">
          <nav className="chips-m" aria-label="Filtros rápidos">
            <Link className={!sp.seccion && !sp.cat && !sp.gratis ? "on" : ""} href="/tienda">Todas</Link>
            <Link className={sp.seccion === "terapia" ? "on" : ""} href={href({ seccion: "terapia", area: undefined })}>Terapia</Link>
            <Link className={sp.seccion === "sombra" ? "on" : ""} href={href({ seccion: "sombra", area: undefined })}>Maestra sombra</Link>
            {categories.map((c) => (
              <Link key={c.slug} className={sp.cat === c.slug ? "on" : ""} href={href({ cat: sp.cat === c.slug ? undefined : c.slug })}>{c.name}</Link>
            ))}
            <Link className={sp.gratis === "1" ? "on" : ""} href={href({ gratis: sp.gratis === "1" ? undefined : "1" })}>Solo gratis</Link>
          </nav>
          <nav className="chips-m chips-age" aria-label="Filtrar por edad">
            <span>Edad</span>
            {EDADES.map((n) => <Link key={n} className={edad === n ? "on" : ""} href={href({ edad: edad === n ? undefined : String(n) })}>{n}</Link>)}
          </nav>
          <div className="tool">
            <form action="/tienda" role="search" className="tool-s">
              {sp.seccion && <input type="hidden" name="seccion" value={sp.seccion} />}
              {edad && <input type="hidden" name="edad" value={edad} />}
              <label htmlFor="q" style={{ position: "absolute", left: -9999 }}>Buscar</label>
              <div className="searchbar">
                <input id="q" name="q" defaultValue={sp.q} placeholder="Buscar por tema o título" />
                <button className="btn btn-pri" style={{ minHeight: 46 }}>Buscar</button>
              </div>
            </form>
            <span className="tool-n">{products.length} {products.length === 1 ? "material" : "materiales"}</span>
          </div>
          {products.length === 0 && locked === 0 ? (
            <div className="box">No encontramos materiales con esos filtros. <Link href="/tienda" style={{ fontWeight: 800 }}>Ver todos</Link></div>
          ) : (
            <div className="grid3 grid-shop">
              {products.map((p) => <ProductCard key={p.id} p={p} payments={payments} />)}
              {Array.from({ length: locked }, (_, i) => <LockedCard key={`l${i}`} kind={kind === "visitante" ? "visitante" : "publico"} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
