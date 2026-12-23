"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icons";

const tabs = [
  { href: "/admin/consultorio", label: "Hoy", ico: "home" },
  { href: "/admin/consultorio/agenda", label: "Agenda", ico: "calendar_month" },
  { href: "/admin/consultorio/pacientes", label: "Pacientes", ico: "groups" },
];

export default function ConsTabs() {
  const path = usePathname();
  const on = (h: string) => (h === "/admin/consultorio" ? path === h : path.startsWith(h));
  return (
    <nav className="cn-tabs" aria-label="Consultorio">
      {tabs.map((t) => <Link key={t.href} href={t.href} className={on(t.href) ? "on" : ""}><Icon n={t.ico} size={20} />{t.label}</Link>)}
      <span className="cn-soon" title="Llegan en las siguientes fases"><Icon n="lock_clock" size={18} />Pagos y Mi espacio: pronto</span>
    </nav>
  );
}
