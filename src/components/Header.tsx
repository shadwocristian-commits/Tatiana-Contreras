import { CONTACTO } from "@/lib/contacto";
import Link from "next/link";
import { createClient, getUser } from "@/lib/supabase/server";
import { getCategorias } from "@/lib/publico";
import { Suspense } from "react";
import NavMenu from "./NavMenu";
import BottomNav from "./BottomNav";
import ForzarClave from "./ForzarClave";
import { Icon } from "./Icons";
import type { Category } from "@/lib/types";

export default async function Header() {
  const [user, cats] = await Promise.all([getUser(), getCategorias()]);
  let admin = false;
  let name = "";
  let mustChange = false;
  let espacio = false;
  if (user) {
    const sb = await createClient();
    const { data } = await sb.from("profiles").select("role,full_name,must_change_password").eq("id", user.id).maybeSingle();
    admin = data?.role === "admin";
    mustChange = !!data?.must_change_password;
    name = data?.full_name || user.email?.split("@")[0] || "Mi cuenta";
    if (data?.role === "familia") { const { data: e } = await sb.rpc("tiene_espacio"); espacio = e === true; }
  }
  return (
    <>
      <div className="promo"><Icon n="bolt" />Descarga inmediata<span className="hide-m"> · Materiales para familias y maestras sombra</span></div>
      <header className="hdr" style={{ position: "sticky" }}>
        <div className="wrap hdr-in" style={{ position: "relative" }}>
          <Link href="/" className="brand"><img src="/images/logo-h-1x.png" srcSet="/images/logo-h-1x.png 1x, /images/logo-h-2x.png 2x, /images/logo-h-3x.png 3x" decoding="async" fetchPriority="high" alt="Vincorai, Centro de Conexiones" width={200} height={46} /></Link>
          <Suspense fallback={null}><NavMenu cats={(cats ?? []) as Category[]} loggedIn={!!user} admin={admin} name={name} espacio={espacio} /></Suspense>
        </div>
      </header>
      {mustChange && <ForzarClave />}
      <BottomNav loggedIn={!!user} admin={admin} />
    </>
  );
}
