import Link from "next/link";
import { createClient, getUser } from "@/lib/supabase/server";
import { getAreasSombra, getCategorias, getPagosActivos } from "@/lib/publico";
import AccessCard from "@/components/AccessCard";
import AreasTabs, { type AreaItem } from "@/components/AreasTabs";
import ProductCard from "@/components/ProductCard";
import { Icon, TherapyIcon } from "@/components/Icons";
import { Brand } from "@/components/Redes";
import { CONTACTO } from "@/lib/contacto";
import type { Category, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const sb = await createClient();
  const [user, payments, { data }, cats, { data: all }, areasSombra] = await Promise.all([
    getUser(),
    getPagosActivos(),
    sb.from("products").select("*").eq("is_published", true).order("created_at", { ascending: false }).limit(4),
    getCategorias(),
    sb.from("products").select("category_id").eq("is_published", true),
    getAreasSombra(),
  ]);
  const products = (data ?? []) as Product[];
  const categories = cats as (Category & { id: string })[];
  const counts = new Map<string, number>();
  (all ?? []).forEach((r: { category_id: string | null }) => r.category_id && counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1));
  const total = all?.length ?? 0;

  const terapiaItems: AreaItem[] = categories.map((c) => {
    const n = counts.get(c.id) ?? 0;
    return { href: `/tienda?cat=${c.slug}`, name: c.name, sub: n === 0 ? "Pronto" : `${n} ${n === 1 ? "material" : "materiales"}`, icon: <TherapyIcon slug={c.slug} />, soon: n === 0 };
  });
  const sombraItems: AreaItem[] = areasSombra.map((a) => ({ href: `/maestra-sombra/${a.slug}`, name: a.name, sub: a.blurb, icon: <Icon n={a.icon} size={34} /> }));

  return (
    <>
      <div className="wrap">
        <section className="hero">
          <div className="hero-l">
            <span className="pill pill-honey" style={{ alignSelf: "flex-start" }}><Icon n="favorite" />Materiales para terapia</span>
            <h1>Recursos listos para cada sesión</h1>
            <p className="lead">Fichas, tarjetas y guías para estimular, enseñar y acompañar. Descarga, imprime y úsalas hoy.</p>
            <form className="searchbar" action="/tienda" role="search">
              <label htmlFor="q" style={{ position: "absolute", left: -9999 }}>Buscar materiales</label>
              <input id="q" name="q" placeholder="Busca: lenguaje, atención, conducta…" />
              <button className="btn btn-pri" style={{ minHeight: 46 }}>Buscar</button>
            </form>
            <div className="quick" aria-label="Atajos por área">
              {categories.slice(0, 4).map((c) => (
                <Link key={c.slug} href={`/tienda?cat=${c.slug}`}>{c.name.replace(/^(Estimulación de|Terapia de|Modificación de|Terapia)\s+/i, "").replace(/^Atención y Concentración$/i, "Atención")}</Link>
              ))}
            </div>
            <div className="trust-line">
              <span><Icon n="bolt" />Descarga inmediata</span>
              <span><Icon n="picture_as_pdf" />PDF para A4</span>
              <span><Icon n="redeem" />Gratis por ahora</span>
            </div>
            {products.length > 0 && (
              <div className="hero-new" aria-label="Materiales recientes">
                <span className="hero-new-t">Recién agregados</span>
                <div className="hero-new-r">
                  {products.slice(0, 3).map((p) => (
                    <Link key={p.slug} href={`/tienda/productos/${p.slug}`} className="hn">
                      {p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" decoding="async" /> : <span className="hn-ph"><Icon n="description" /></span>}
                      <b>{p.title}</b>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          {user ? (
            <section className="access" aria-label="Tu cuenta">
              <h2 style={{ fontSize: 28 }}>Qué bueno verte de nuevo</h2>
              <p style={{ margin: 0 }}>Tus materiales están listos para descargar cuando los necesites.</p>
              <Link className="btn btn-pri" href="/cuenta/mis-compras" style={{ color: "#fff" }}>Ir a mis materiales</Link>
              <Link className="btn" href="/tienda">Seguir explorando</Link>
            </section>
          ) : (
            <AccessCard initial="registro" />
          )}
        </section>

        <section className="sec" id="terapias">
          <AreasTabs terapia={terapiaItems} sombra={sombraItems} />
        </section>
      </div>

      <section id="guia" className="guide" aria-label="Cómo usar la tienda">
        <div className="wrap guide-in">
          <div className="guide-doll">
            <div className="halo"><img src="/images/guia.png" alt="Guía virtual de la tienda" /></div>
            <div className="bubble">¡Hola! Soy tu guía.<br />¡Sígueme!</div>
          </div>
          <div style={{ flex: "1 1 560px" }}>
            <h2 className="sec-t" style={{ marginBottom: 16 }}>Cómo usar la tienda</h2>
            <div className="steps" style={{ flex: "none" }}>
              <div className="step"><b className="n"><Icon n="search" /></b><h3>Elige tu área</h3><span>Por tipo de terapia o por área de aprendizaje.</span></div>
              <div className="step"><b className="n"><Icon n="person_add" /></b><h3>Crea tu cuenta</h3><span>Es gratis y toma un minuto.</span></div>
              <div className="step"><b className="n"><Icon n="download" /></b><h3>Descarga e imprime</h3><span>PDF listo para A4, al instante.</span></div>
            </div>
            <p style={{ margin: "18px 0 0" }}><Link className="btn btn-pri" href="/guia" style={{ color: "#fff" }}><Icon n="auto_awesome" />Que la guía me recomiende</Link></p>
            <p className="facts-line" aria-label="La tienda en cifras">
              <span><b>{total}</b>{total === 1 ? "material" : "materiales"}</span>
              <span><b>{categories.length}</b>tipos de terapia</span>
              <span><b>PDF</b>para A4</span>
              <span><b>Gratis</b>por ahora</span>
            </p>
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="sec">
          <div className="sec-h"><h2 className="sec-t">Lo más nuevo</h2><Link href="/tienda" style={{ fontWeight: 800 }}>Ver todo</Link></div>
          {products.length === 0 ? <p>Pronto habrá nuevos materiales.</p> : (
            <div className="grid4">{products.map((p) => <ProductCard key={p.id} p={p} payments={payments} />)}</div>
          )}
        </section>

        <section className="sec">
          <div className="band" aria-labelledby="conecta-t">
            <div className="band-h">
              <h2 id="conecta-t" className="sec-t">Conecta con nosotros</h2>
              <p>{CONTACTO.intro}</p>
              <a className="btn btn-cta" href={CONTACTO.wa} target="_blank" rel="noopener noreferrer"><Brand n="wa" size={22} />Informes: {CONTACTO.telefono}</a>
            </div>
            <div className="band-c">
              {CONTACTO.redes.map((r) => (
                <a key={r.id} className={`band-card soc-${r.id}`} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre}: ${r.usuario} (se abre en otra pestaña)`}>
                  <span className="soc-i"><Brand n={r.id} size={26} /></span>
                  <b>{r.nombre}</b>
                  <small>{r.usuario}</small>
                  <em>Seguir</em>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
