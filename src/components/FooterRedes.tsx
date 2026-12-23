"use client";
import { usePathname } from "next/navigation";
import { Brand } from "./Redes";
import { CONTACTO } from "@/lib/contacto";

/** Franja del pie: redes y correo, una sola vez. No sale en Contacto (ya tiene todo). */
export default function FooterRedes() {
  if (usePathname().startsWith("/info/contacto")) return null;
  return (
    <div className="fs">
      <div className="fs-l">
        <b>Síguenos</b>
        <span className="gracias-r">
          {CONTACTO.redes.map((r) => (
            <a key={r.id} href={r.href} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre}: ${r.usuario} (se abre en otra pestaña)`} className={`soc-${r.id}`}><Brand n={r.id} size={22} /></a>
          ))}
        </span>
      </div>
      <a className="fs-m" href={`mailto:${CONTACTO.correo}`} aria-label={`Escribir a ${CONTACTO.correo}`}><Brand n="ml" size={20} /><span>{CONTACTO.correo}</span></a>
    </div>
  );
}
