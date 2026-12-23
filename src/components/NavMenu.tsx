"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import Glass from "./Glass";
import { signOut } from "@/app/actions";
import { Icon } from "./Icons";
import type { Category } from "@/lib/types";

export default function NavMenu({ cats, loggedIn, admin, name, espacio = false }: { cats: Category[]; loggedIn: boolean; admin: boolean; name: string; espacio?: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const path = usePathname();
  const sp = useSearchParams();
  const spKey = sp.toString();
  // El menú de Tienda se cierra al cambiar de página, al hacer clic fuera, con Esc o al abrir otro menú.
  useEffect(() => { setOpen(false); }, [path, spKey]);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest("#mega") || t.closest("[aria-controls='mega']")) return;
      setOpen(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); };
  }, [open]);
  const inShop = path.startsWith("/tienda") && !path.startsWith("/tienda/productos");
  const area = sp.get("area"), gratis = sp.get("gratis") === "1";
  const onTienda = inShop && !area && !gratis;
  const terapias = (
    <div className="mega-col">
      <h3>Tipo de terapia</h3>
      {cats.map((c) => (
        <Link key={c.slug} className="mi" href={`/tienda?cat=${c.slug}`} onClick={close}>{c.name}</Link>
      ))}
      <Link className="mi" href="/tienda" onClick={close} style={{ fontWeight: 800 }}>Ver todo</Link>
    </div>
  );
  const areas = (
    <div className="mega-col">
      <h3>Área</h3>
      <Link className="mi" href="/tienda?area=clinica" onClick={close}><Icon n="psychology" />Clínica</Link>
      <Link className="mi" href="/maestra-sombra" onClick={close}><Icon n="diversity_1" />Maestra sombra</Link>
    </div>
  );
  return (
    <>
      <Glass as="nav" className="nav" aria-label="Principal">
        <button className={`navb${onTienda ? " on" : ""}`} aria-expanded={open} aria-controls="mega" onClick={() => setOpen(!open)}><Icon n="storefront" />Tienda<Icon n="expand_more" /></button>
        <Link className={`navb${inShop && area === "clinica" ? " on" : ""}`} href="/tienda?area=clinica" onClick={close}><Icon n="psychology" />Clínica</Link>
        <Link className={`navb${path.startsWith("/maestra-sombra") ? " on" : ""}`} href="/maestra-sombra" onClick={close}><Icon n="diversity_1" />Maestra sombra</Link>
        <Link className={`navb${inShop && gratis ? " on" : ""}`} href="/tienda?gratis=1" onClick={close}><Icon n="redeem" />Gratis</Link>
        <Link className={`navb${path.startsWith("/guia") ? " on" : ""}`} href="/guia" onClick={close}><Icon n="auto_awesome" />Tu guía</Link>
      </Glass>
      <div className="actions">
        {loggedIn ? (
          <details className="acct">
            <summary aria-label="Menú de mi cuenta"><i>{name.charAt(0).toUpperCase()}</i><span className="acct-n">{name.split(" ")[0]}</span><Icon n="expand_more" /></summary>
            <div className="acct-pop">
              {admin && <Link href="/admin"><Icon n="admin_panel_settings" />Panel de administración</Link>}
              {espacio && <Link href="/mi-espacio"><Icon n="favorite" />Mi espacio</Link>}
              <Link href="/cuenta/mis-compras"><Icon n="inventory_2" />Mis materiales</Link>
              <Link href="/cuenta/perfil"><Icon n="account_circle" />Mi perfil</Link>
              <form action={signOut}><button className="out"><Icon n="logout" />Salir</button></form>
            </div>
          </details>
        ) : (
          <>
            <Link className="btn hide-m" href="/registro" style={{ minHeight: 46 }}>Crear cuenta</Link>
            <Link className="btn btn-pri" href="/ingresar" style={{ minHeight: 46, color: "#fff" }}>Ingresar</Link>
          </>
        )}
      </div>
      {open && (
        <div id="mega" className="mega">
          <div className="wrap mega-in">
            {terapias}
            {areas}
            <div className="mega-promo">
              <span className="mega-promo-i" aria-hidden><Icon n="redeem" /></span>
              <h3 style={{ fontSize: 22 }}>Materiales gratis</h3>
              <span style={{ fontSize: 14 }}>Descarga y prueba los materiales sin costo.</span>
              <Link className="btn btn-pri" href="/tienda?gratis=1" onClick={close} style={{ alignSelf: "flex-start", color: "#fff" }}>Ver gratis</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
