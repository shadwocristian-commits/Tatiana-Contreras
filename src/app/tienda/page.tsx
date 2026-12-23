import Link from "next/link";
import { createClient, getAccountKind } from "@/lib/supabase/server";
import { getCategorias, getPagosActivos } from "@/lib/publico";
import ProductCard, { LockedCard } from "@/components/ProductCard";
import type { Category, Product } from "@/lib/types";
import { EDADES, sirveParaEdad } from "@/lib/edad";
import FiltrosPanel, { type Group } from "@/components/FiltrosPanel";
import { Icon, therapyIconName } from "@/components/Icons";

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

  const { data: baseData } = await sb.from("products").select("category_id,section,area,age_range,is_free,price_cents").eq("is_published", true);
  const base = (baseData ?? []) as { category_id: string | null; section: string | null; area: string | null; age_range: string | null; is_free: boolean | null; price_cents: number | null }[];
  const okSec = (b: (typeof base)[number], sec: string | undefined) => !sec || b.section === sec;
  const okCat = (b: (typeof base)[number], id: string | undefined) => !id || b.category_id === id;
  const okEdad = (b: (typeof base)[number], e: number | null) => e === null || sirveParaEdad(b.age_range, e);
  const okGratis = (b: (typeof base)[number]) => sp.gratis !== "1" || b.is_free === true || b.price_cents === 0;
  const okArea = (b: (typeof base)[number]) => sp.area !== "clinica" || b.area === "clinica";
  const secSel = sp.seccion === "terapia" || sp.seccion === "sombra" ? sp.seccion : undefined;
  const nCat = (id: string) => base.filter((b) => okSec(b, secSel) && okEdad(b, edad) && okGratis(b) && okArea(b) && b.category_id === id).length;
  const nEdad = (n: number) => base.filter((b) => okSec(b, secSel) && okCat(b, cat?.id) && okGratis(b) && okArea(b) && sirveParaEdad(b.age_range, n)).length;
  const nSec = (k?: string) => base.filter((b) => okSec(b, k) && okCat(b, cat?.id) && okEdad(b, edad) && okGratis(b) && okArea(b)).length;
  const totalCat = (id: string) => base.filter((b) => b.category_id === id).length;
  const groups: Group[] = [
    { id: "sec", title: "Sección", kind: "list", open: !!secSel, opts: [
      { label: "Todas", icon: "apps", on: !secSel, href: href({ seccion: undefined, area: undefined }), count: nSec() },
      { label: "Terapia", icon: "psychology", on: secSel === "terapia", href: href({ seccion: "terapia", area: undefined }), count: nSec("terapia") },
      { label: "Maestra sombra", icon: "diversity_1", on: secSel === "sombra", href: href({ seccion: "sombra", area: undefined }), count: nSec("sombra") },
    ] },
    { id: "cat", title: "Tipo de terapia", kind: "list", open: true, opts: categories.map((c) => ({
      label: c.name, icon: therapyIconName(c.slug), on: sp.cat === c.slug, soon: totalCat(c.id) === 0, count: nCat(c.id),
      href: href({ cat: sp.cat === c.slug ? undefined : c.slug }),
    })) },
    { id: "edad", title: "Edad", kind: "chips", open: true, opts: EDADES.map((n) => ({ label: `${n} años`, on: edad === n, count: nEdad(n), href: href({ edad: edad === n ? undefined : String(n) }) })) },
    { id: "precio", title: "Precio", kind: "switch", open: !!sp.gratis, opts: [{ label: "Solo gratis", on: sp.gratis === "1", href: href({ gratis: sp.gratis === "1" ? undefined : "1" }) }] },
  ];
  const chips: { label: string; href: string }[] = [];
  if (cat) chips.push({ label: cat.name, href: href({ cat: undefined }) });
  if (edad) chips.push({ label: `${edad} años`, href: href({ edad: undefined }) });
  if (secSel) chips.push({ label: secSel === "sombra" ? "Maestra sombra" : "Terapia", href: href({ seccion: undefined }) });
  if (sp.area === "clinica") chips.push({ label: "Clínica", href: href({ area: undefined }) });
  if (sp.gratis === "1") chips.push({ label: "Solo gratis", href: href({ gratis: undefined }) });
  if (sp.q) chips.push({ label: `“${sp.q}”`, href: href({ q: undefined }) });
  const clearHref = sp.q ? `/tienda?q=${encodeURIComponent(sp.q)}` : "/tienda";

  return (
    <div className="wrap">
      <div className="crumb"><Link href="/">Inicio</Link> / <b>Tienda</b></div>
      <h1 style={{ fontSize: 56, marginTop: 8 }}>Materiales</h1>
      <div className="shop">
        <div className="fpw"><FiltrosPanel groups={groups} active={chips.filter((c) => !c.label.startsWith("“")).length} total={products.length} clearHref={clearHref} /></div>
        <section className="catalog">
          {chips.length > 0 && (
            <div className="fp-act" aria-label="Filtros activos">
              <small>Filtros activos:</small>
              {chips.map((c) => <Link key={c.label} className="fp-ac" href={c.href} scroll={false} aria-label={`Quitar filtro ${c.label}`}>{c.label}<Icon n="close" /></Link>)}
              <Link className="fp-clr" href="/tienda" scroll={false}>Limpiar todo</Link>
            </div>
          )}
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
