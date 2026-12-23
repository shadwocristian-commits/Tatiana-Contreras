import Link from "next/link";
import { Icon } from "./Icons";
import { Brand } from "./Redes";

/** Pastilla de ayuda: lleva al formulario (msg) o a WhatsApp (wa). */
export default function Ayuda({ href, tipo, titulo, sub, externo }: { href: string; tipo: "msg" | "wa"; titulo: string; sub: string; externo?: boolean }) {
  const ico = tipo === "wa" ? <Brand n="wa" size={22} /> : <Icon n="forum" />;
  const inner = (
    <>
      <span className="ay-i" aria-hidden>{ico}</span>
      <span className="ay-t"><b>{titulo}</b><small>{sub}</small></span>
      <Icon n="arrow_forward" />
    </>
  );
  return externo
    ? <a className="ay" href={href} target="_blank" rel="noopener noreferrer">{inner}</a>
    : <Link className="ay" href={href}>{inner}</Link>;
}
