import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function Resumen() {
  const sb = await createClient();
  const since = new Date(Date.now() - 14 * 86400000).toISOString();
  const { count: nProd } = await sb.from("products").select("*", { count: "exact", head: true });
  const { count: nDl } = await sb.from("downloads").select("*", { count: "exact", head: true });
  const { count: nUsers } = await sb.from("profiles").select("*", { count: "exact", head: true });
  const { count: nPend } = await sb.from("reviews").select("*", { count: "exact", head: true }).eq("status", "pending");
  const { data: dls } = await sb.from("downloads").select("created_at,product_id").gte("created_at", since);
  const { count: nRec } = await sb.from("reclamos").select("*", { count: "exact", head: true }).eq("estado", "pendiente");
  const { data: allProds } = await sb.from("products").select("id,title,status,cover_url,file_path,age_range");
  const { data: dlAll } = await sb.from("downloads").select("product_id");
  const incompletos = (allProds ?? []).filter((x: { status: string; cover_url: string | null; file_path: string | null; age_range: string | null }) => x.status !== "archivado" && (!x.cover_url || !x.file_path || !x.age_range));
  const conteo = new Map<string, number>();
  (dlAll ?? []).forEach((d: { product_id: string }) => conteo.set(d.product_id, (conteo.get(d.product_id) ?? 0) + 1));
  const ranking = (allProds ?? []).map((x: { id: string; title: string }) => ({ title: x.title, n: conteo.get(x.id) ?? 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 5);
  const topMax = Math.max(1, ...ranking.map((r) => r.n));
  const { data: cats } = await sb.from("categories").select("id,name").order("sort");
  const { data: prods } = await sb.from("products").select("category_id");

  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10));
  const perDay = days.map((d) => (dls ?? []).filter((x: { created_at: string }) => x.created_at.slice(0, 10) === d).length);
  const max = Math.max(1, ...perDay);
  const esta = perDay.slice(7).reduce((a, b) => a + b, 0);
  const previa = perDay.slice(0, 7).reduce((a, b) => a + b, 0);
  const delta = esta - previa;
  const porAtender = (nPend ?? 0) + (nRec ?? 0) + incompletos.length;
  const byCat = (cats ?? []).map((c: { id: string; name: string }) => ({ name: c.name, n: (prods ?? []).filter((p: { category_id: string | null }) => p.category_id === c.id).length }));

  return (
    <>
      <div className="adm-top"><h1>Resumen</h1><Link className="btn btn-honey" href="/admin/materiales/nuevo">+ Nuevo material</Link></div>
      <section className="adm-c todo" aria-label="Por atender">
        <h2>Por atender</h2>
        {porAtender === 0 ? <p style={{ margin: 0 }}>Todo al día. No hay nada pendiente.</p> : (
          <ul>
            {(nPend ?? 0) > 0 && <li><Link href="/admin/opiniones"><b>{nPend}</b> {nPend === 1 ? "opinión por revisar" : "opiniones por revisar"}<span>Revisar</span></Link></li>}
            {(nRec ?? 0) > 0 && <li><Link href="/admin/reclamos"><b>{nRec}</b> {nRec === 1 ? "reclamo sin responder" : "reclamos sin responder"}<span>Responder</span></Link></li>}
            {incompletos.length > 0 && <li><Link href="/admin/materiales"><b>{incompletos.length}</b> {incompletos.length === 1 ? "material con datos incompletos" : "materiales con datos incompletos"}<span>Completar</span></Link></li>}
          </ul>
        )}
      </section>
      <div className="adm-k">
        <div className="adm-c"><small>Materiales</small><span className="v" style={{ color: "var(--cacao)" }}>{nProd ?? 0}</span></div>
        <div className="adm-c"><small>Descargas</small><span className="v" style={{ color: "var(--cacao)" }}>{nDl ?? 0}</span><small className={"delta " + (delta > 0 ? "up" : delta < 0 ? "dn" : "")}>{delta === 0 ? "Igual que la semana pasada" : `${delta > 0 ? "+" : ""}${delta} vs semana pasada`}</small></div>
        <div className="adm-c"><small>Opiniones por revisar</small><span className="v" style={{ color: "var(--cacao)" }}>{nPend ?? 0}</span></div>
        <div className="adm-c"><small>Usuarios</small><span className="v" style={{ color: "var(--sky)" }}>{nUsers ?? 0}</span></div>
      </div>
      <div className="adm-2">
        <div className="adm-c">
          <h2>Descargas de los últimos 14 días</h2>
          <div className="adm-bars" role="img" aria-label="Descargas por día">
            {perDay.map((n, i) => <i key={days[i]} className={n === max && n > 0 ? "hi" : ""} style={{ height: `${(n / max) * 100}%` }} title={`${days[i]}: ${n}`} />)}
          </div>
        </div>
        <div className="adm-c">
          <h2 style={{ marginBottom: 8 }}>Por tipo de terapia</h2>
          {byCat.map((c) => <div key={c.name} className="adm-l"><span>{c.name}</span><b>{c.n}</b></div>)}
        </div>
      </div>
      <div className="adm-c">
        <h2 style={{ marginBottom: 8 }}>Más descargados</h2>
        {ranking.length === 0 ? <p style={{ margin: 0 }}>Aún no hay descargas.</p> : ranking.map((r) => (
          <div key={r.title} className="rank"><span>{r.title}</span><i style={{ width: `${(r.n / topMax) * 100}%` }} /><b>{r.n}</b></div>
        ))}
      </div>
    </>
  );
}
