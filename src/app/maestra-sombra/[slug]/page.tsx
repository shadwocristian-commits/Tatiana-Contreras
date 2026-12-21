import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAreasSombra, getPagosActivos } from "@/lib/publico";
import ProductCard from "@/components/ProductCard";
import { Icon } from "@/components/Icons";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = (await getAreasSombra()).find((x) => x.slug === slug);
  return { title: a ? `Maestra sombra · ${a.name}` : "Maestra sombra" };
}

export default async function AreaSombra({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = (await getAreasSombra()).find((x) => x.slug === slug);
  if (!area) notFound();
  const sb = await createClient();
  const [payments, { data }] = await Promise.all([
    getPagosActivos(),
    sb.from("products").select("*").eq("is_published", true).eq("section", "sombra").eq("shadow_area_id", area.id).order("created_at", { ascending: false }),
  ]);
  const products = (data ?? []) as Product[];
  return (
    <div className="wrap">
      <div style={{ padding: "28px 0 0", fontSize: 14 }}><Link href="/">Inicio</Link> / <Link href="/maestra-sombra">Maestra sombra</Link> / <b>{area.name}</b></div>
      <h1 style={{ fontSize: 48, marginTop: 8, display: "flex", gap: 12, alignItems: "center" }}><Icon n={area.icon} size={44} />{area.name}</h1>
      <p className="lead">{area.blurb}</p>
      {products.length === 0 ? (
        <div className="box">Pronto habrá materiales en esta área. <Link href="/maestra-sombra" style={{ fontWeight: 800 }}>Ver otras áreas</Link></div>
      ) : (
        <div className="grid3" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))" }}>
          {products.map((p) => <ProductCard key={p.id} p={p} payments={payments} />)}
        </div>
      )}
    </div>
  );
}
