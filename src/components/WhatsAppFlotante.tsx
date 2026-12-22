"use client";
import { usePathname } from "next/navigation";
import { Brand } from "./Redes";
import { CONTACTO } from "@/lib/contacto";

export default function WhatsAppFlotante() {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/tienda/productos") || path.startsWith("/guia") || path.startsWith("/ingresar") || path.startsWith("/registro")) return null;
  return (
    <a className="wa-fab" href={CONTACTO.wa} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp (se abre en otra pestaña)">
      <Brand n="wa" size={28} />
    </a>
  );
}
