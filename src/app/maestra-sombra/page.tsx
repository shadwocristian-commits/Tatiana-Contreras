import Link from "next/link";
import { createClient, getAccountKind } from "@/lib/supabase/server";
import { getAreasSombra } from "@/lib/publico";
import { Icon } from "@/components/Icons";

export const metadata = { title: "Maestra sombra" };
export const dynamic = "force-dynamic";

export default async function MaestraSombra() {
  const areas = await getAreasSombra();
  const sb = await createClient();
  const { data } = await sb.from("products").select("shadow_area_id").eq("is_published", true).eq("section", "sombra");
  const counts = new Map<string, number>();
  (data ?? []).forEach((r: { shadow_area_id: string | null }) => r.shadow_area_id && counts.set(r.shadow_area_id, (counts.get(r.shadow_area_id) ?? 0) + 1));
  const kind = await getAccountKind();
  return (
    <div className="wrap">
      <div style={{ padding: "28px 0 0", fontSize: 14 }}><Link href="/">Inicio</Link> / <b>Maestra sombra</b></div>
      <section className="sec">
        <span className="pill pill-honey" style={{ alignSelf: "flex-start" }}><Icon n="diversity_1" />Maestra sombra</span>
        <h1 style={{ fontSize: 56, marginTop: 8 }}>Elige el área</h1>
        <p className="lead" style={{ maxWidth: 620 }}>Materiales para acompañar a niños y niñas en el aula y en casa. Toca un área para ver sus materiales.{kind === "visitante" && <> Algunos son solo para familias: <Link href="/registro" style={{ fontWeight: 800 }}>crea tu cuenta</Link>.</>}</p>
        <div className="tiles">
          {areas.map((a) => {
            const n = counts.get(a.id) ?? 0;
            return (
              <Link key={a.slug} href={`/maestra-sombra/${a.slug}`} className={`tile ${a.tone}`}>
                <span className="ic"><Icon n={a.icon} size={34} /></span>
                <h3 style={{ marginTop: 74 }}>{a.name}</h3>
                <span>{a.blurb}</span>
                <span style={{ fontWeight: 800 }}>{n === 0 ? "Pronto" : `${n} ${n === 1 ? "material" : "materiales"}`}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
