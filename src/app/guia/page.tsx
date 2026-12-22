import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCategorias } from "@/lib/publico";
import GuiaAsistente, { type GC, type GP } from "@/components/GuiaAsistente";

export const metadata = { title: "Tu guía de materiales", description: "Responde 3 preguntas y te recomendamos materiales según el objetivo y la edad." };
export const dynamic = "force-dynamic";

export default async function Guia() {
  const sb = await createClient();
  const [cats, { data }] = await Promise.all([
    getCategorias(),
    sb.from("products").select("slug,title,cover_url,category_id,age_range,format,section,audience,is_free,price_cents").eq("is_published", true).order("created_at", { ascending: false }),
  ]);
  return (
    <div className="wrap" style={{ paddingBottom: 56 }}>
      <div className="crumb"><Link href="/">Inicio</Link> / <b>Guía</b></div>
      <div className="guia-top">
        <div className="halo"><img src="/images/guia.png" alt="Guía virtual de Vincorai" /></div>
        <div>
          <h1 className="guia-h">Tu guía de materiales</h1>
          <p style={{ margin: 0 }}>Responde 3 preguntas y te mostramos los materiales que mejor encajan.</p>
        </div>
      </div>
      <GuiaAsistente products={(data ?? []) as GP[]} categories={cats as GC[]} />
    </div>
  );
}
