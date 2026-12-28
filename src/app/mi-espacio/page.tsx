import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import MiEspacio, { type Hijo, type Trabajos } from "@/components/MiEspacio";
import ConsentimientoFamilia from "@/components/ConsentimientoFamilia";
import { Icon } from "@/components/Icons";

export const metadata = { title: "Mi espacio", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await getUser();
  if (!user) redirect("/ingresar?next=/mi-espacio");
  const sb = await createClient();
  const { data: pend } = await sb.rpc("fam_consentimiento");
  const pendientes = (Array.isArray(pend) ? pend : []) as { id: string; nombre: string }[];
  if (pendientes.length) return <ConsentimientoFamilia pendientes={pendientes} />;
  const { data } = await sb.rpc("mi_espacio");
  const hijos = (Array.isArray(data) ? data : []) as Hijo[];
  if (!hijos.length)
    return (
      <div className="wrap" style={{ padding: "40px 28px 64px", maxWidth: 560 }}>
        <h1 style={{ fontSize: 36, marginBottom: 10 }}>Mi espacio</h1>
        <div className="msg" role="status"><Icon n="info" />Tu espacio aún no está activado. Pide a tu psicóloga que lo active con el correo de esta cuenta.</div>
      </div>
    );
  const { data: tr, error: trErr } = await sb.rpc("fam_trabajos");
  const trabajos = !trErr && tr && Array.isArray((tr as Trabajos).archivos) ? (tr as Trabajos) : null;
  return <MiEspacio hijos={hijos} uid={user.id} trabajos={trabajos} />;
}
