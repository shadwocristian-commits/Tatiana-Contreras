import { redirect } from "next/navigation";
import { Icon } from "@/components/Icons";
import { createClient, getUser } from "@/lib/supabase/server";
import Carpeta, { type Item } from "@/components/Carpeta";

export const metadata = { title: "Mi carpeta" };
export const dynamic = "force-dynamic";

type Row = { id: string; products: { id: string; slug: string; title: string; format: string | null; cover_url: string | null; age_range: string | null } | null; orders: { created_at: string } | null };

export default async function MisCompras({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  const { aviso } = await searchParams;
  const sb = await createClient();
  const user = await getUser();
  if (!user) redirect("/ingresar?next=/cuenta/mis-compras");
  const { data } = await sb
    .from("order_items")
    .select("id, products(id,slug,title,format,cover_url,age_range), orders!inner(user_id,status,created_at)")
    .eq("orders.user_id", user.id)
    .in("orders.status", ["paid", "free"]);
  const rows = (data ?? []) as unknown as Row[];
  const seen = new Set<string>();
  const mine: Item[] = rows.flatMap((r) => (r.products && !seen.has(r.products.id) ? (seen.add(r.products.id), [r.products]) : []));
  return (
    <div className="wrap" style={{ padding: "28px 28px 56px" }}>
      <h1 style={{ fontSize: 40, marginBottom: 14 }}>Mi carpeta</h1>
      {aviso && <div className="msg msg-err" role="alert" style={{ marginTop: 14 }}><Icon n="info" />{aviso.slice(0, 160)}</div>}
      <Carpeta mine={mine} />
    </div>
  );
}
